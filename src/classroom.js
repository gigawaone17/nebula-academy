/**
 * Custom A-Frame components for the interactive VR Classroom.
 */

// 1. Floating Hologram Component (Sine wave translation)
AFRAME.registerComponent('floating-hologram', {
  schema: {
    speed: { type: 'number', default: 1.5 },
    height: { type: 'number', default: 0.15 },
    rotSpeed: { type: 'number', default: 5 }
  },

  init: function () {
    this.initialY = this.el.object3D.position.y;
    this.initialRotY = this.el.object3D.rotation.y;
    this.time = 0;
  },

  tick: function (time, timeDelta) {
    this.time += timeDelta / 1000;
    
    // Floating up and down
    var yOffset = Math.sin(this.time * this.data.speed) * this.data.height;
    this.el.object3D.position.y = this.initialY + yOffset;
    
    // Slow rotation
    if (this.data.rotSpeed > 0) {
      this.el.object3D.rotation.y = this.initialRotY + (this.time * (this.data.rotSpeed * Math.PI / 180));
    }
  }
});

// 2. Interactable Teacher Component
AFRAME.registerComponent('interactable-teacher', {
  schema: {
    interactionDistance: { type: 'number', default: 4.5 }
  },

  init: function () {
    this.el.classList.add('clickable');
    this.cameraEl = null;
    this.promptEl = null;
    this.reticleEl = null;
    
    this.isNear = false;
    this.isHovered = false;

    // Bind event listeners
    this.onMouseEnter = this.onMouseEnter.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onKeyPress = this.onKeyPress.bind(this);

    this.el.addEventListener('mouseenter', this.onMouseEnter);
    this.el.addEventListener('mouseleave', this.onMouseLeave);
    this.el.addEventListener('click', this.onClick);
    window.addEventListener('keydown', this.onKeyPress);
    
    // Attempt initial query (may be null if parsed early)
    this.resolveElements();
  },

  resolveElements: function () {
    if (!this.cameraEl) this.cameraEl = document.querySelector('#camera');
    if (!this.promptEl) this.promptEl = document.querySelector('#interaction-prompt');
    if (!this.reticleEl) this.reticleEl = document.querySelector('#reticle');
  },

  remove: function () {
    this.el.removeEventListener('mouseenter', this.onMouseEnter);
    this.el.removeEventListener('mouseleave', this.onMouseLeave);
    this.el.removeEventListener('click', this.onClick);
    window.removeEventListener('keydown', this.onKeyPress);
  },

  onMouseEnter: function () {
    this.isHovered = true;
    // Mark globally that teacher is being hovered (priority over chairs)
    window._teacherHovered = true;
    this.resolveElements();
    if (this.isNear) {
      if (this.reticleEl) this.reticleEl.classList.add('hovering');
      if (this.promptEl) {
        // Show teacher-specific prompt (override any chair prompt)
        this.promptEl.innerHTML = '<span class="key-badge">E</span> Klik untuk Berbicara';
        this.promptEl.classList.add('visible');
      }
      // Scale visual indicator slightly
      this.animateScale(1.05);
    }
  },

  onMouseLeave: function () {
    this.isHovered = false;
    window._teacherHovered = false;
    this.resolveElements();
    if (this.reticleEl) this.reticleEl.classList.remove('hovering');
    if (this.promptEl) this.promptEl.classList.remove('visible');
    this.animateScale(1.0);
  },

  onClick: function () {
    if (this.isNear) {
      this.triggerInteraction();
    }
  },

  onKeyPress: function (e) {
    // Ignore E key if user is typing in an input field or textarea
    var activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    
    // Interact using 'E' key — works even when sitting
    if ((e.key === 'e' || e.key === 'E') && this.isNear && this.isHovered) {
      this.triggerInteraction();
    }
  },

  triggerInteraction: function () {
    // Custom event to communicate with main.js
    this.el.emit('teacher-interact');
    
    // Play interaction anim
    var robotEl = this.el.querySelector('[robot-animations]');
    if (robotEl) {
      robotEl.emit('interacted');
    }
  },

  animateScale: function (scaleFactor) {
    var headEl = this.el.querySelector('.robot-head');
    if (headEl) {
      headEl.setAttribute('animation__hoverScale', {
        property: 'scale',
        to: `${scaleFactor} ${scaleFactor} ${scaleFactor}`,
        dur: 200,
        easing: 'easeOutQuad'
      });
    }
  },

  tick: function () {
    this.resolveElements();
    if (!this.cameraEl) return;
    
    // Distance check between camera and teacher
    var cameraPos = this.cameraEl.object3D.position;
    var teacherPos = this.el.object3D.position;
    var distance = cameraPos.distanceTo(teacherPos);

    if (distance <= this.data.interactionDistance) {
      if (!this.isNear) {
        this.isNear = true;
        // If hovered and user just entered range
        if (this.isHovered) {
          if (this.reticleEl) this.reticleEl.classList.add('hovering');
          if (this.promptEl) {
            this.promptEl.innerHTML = '<span class="key-badge">E</span> Klik untuk Berbicara';
            this.promptEl.classList.add('visible');
          }
        }
      }
    } else {
      if (this.isNear) {
        this.isNear = false;
        if (this.reticleEl) this.reticleEl.classList.remove('hovering');
        if (this.promptEl) this.promptEl.classList.remove('visible');
      }
    }
  }
});

// 3. Robot Animations Controller (Slight movements based on states)
AFRAME.registerComponent('robot-animations', {
  schema: {
    state: { type: 'string', default: 'idle' } // idle, thinking, happy, correct, incorrect, speaking
  },

  init: function () {
    this.leftHand = null;
    this.rightHand = null;
    this.head = null;
    this.eyes = null;
    this.torso = null;
    this.time = 0;
    this.initialized = false;

    // Listen for state change events
    this.el.addEventListener('state-change', (e) => {
      this.setRobotState(e.detail.state);
    });

    // Wait for the entity and its children to be fully loaded
    if (this.el.hasLoaded) {
      this.setupRobot();
    } else {
      this.el.addEventListener('loaded', () => {
        this.setupRobot();
      });
    }
  },

  setupRobot: function () {
    try {
      this.leftHand = this.el.querySelector('.left-hand');
      this.rightHand = this.el.querySelector('.right-hand');
      this.head = this.el.querySelector('.robot-head');
      this.eyes = this.el.querySelector('.robot-eyes');
      this.torso = this.el.querySelector('.robot-torso');
      this.initialized = true;
      this.setRobotState(this.data.state || 'idle');
    } catch(err) {
      // Failed to setup robot
    }
  },

  setRobotState: function (state) {
    this.data.state = state;
    if (!this.initialized || !this.head || !this.eyes) return;

    let eyeColor = '#00f3ff'; // Default cyan
    switch (state) {
      case 'happy':
      case 'correct':
        eyeColor = '#39ff14'; // Green
        this.el.emit('animate-happy');
        break;
      case 'incorrect':
        eyeColor = '#ff007f'; // Pink/Red
        this.el.emit('animate-sad');
        break;
      case 'thinking':
        eyeColor = '#bd00ff'; // Purple
        this.el.emit('animate-thinking');
        break;
      case 'speaking':
        eyeColor = '#00f3ff'; // Cyan
        this.el.emit('animate-speaking');
        break;
      case 'idle':
      default:
        eyeColor = '#00f3ff'; // Cyan
        break;
    }

    this.eyes.setAttribute('material', { color: eyeColor });
  },

  tick: function (time, timeDelta) {
    this.time += timeDelta / 1000;
    var state = this.data.state;

    // Add idle breathing movements
    if (this.torso) {
      this.torso.object3D.position.y = Math.sin(this.time * 2) * 0.02;
    }

    if (this.head) {
      this.head.object3D.rotation.x = Math.sin(this.time * 1.5) * 0.03;
      this.head.object3D.rotation.z = Math.cos(this.time * 0.8) * 0.02;
    }

    // Animate hands based on states
    if (this.leftHand && this.rightHand) {
      if (state === 'idle') {
        this.leftHand.object3D.position.y = Math.sin(this.time * 2.5) * 0.03 - 0.2;
        this.rightHand.object3D.position.y = Math.cos(this.time * 2.5) * 0.03 - 0.2;
        this.leftHand.object3D.rotation.z = 0;
        this.rightHand.object3D.rotation.z = 0;
      } 
      else if (state === 'speaking') {
        // Dynamic hand gestures
        this.leftHand.object3D.position.y = Math.sin(this.time * 6) * 0.08 - 0.1;
        this.rightHand.object3D.position.y = Math.cos(this.time * 5) * 0.08 - 0.1;
        this.leftHand.object3D.rotation.z = Math.sin(this.time * 3) * 0.2;
        this.rightHand.object3D.rotation.z = Math.cos(this.time * 3) * 0.2;
      }
      else if (state === 'thinking') {
        // Put one hand up to head
        this.leftHand.object3D.position.y = Math.sin(this.time * 1) * 0.02 - 0.2;
        this.rightHand.object3D.position.set(0.4, 0.25, -0.2); // Hand near chin
        this.rightHand.object3D.rotation.set(0.5, 0, -0.5);
      }
      else if (state === 'correct' || state === 'happy') {
        // High hands celebration!
        this.leftHand.object3D.position.set(-0.45, 0.4 + Math.sin(this.time * 8) * 0.05, -0.2);
        this.rightHand.object3D.position.set(0.45, 0.4 + Math.cos(this.time * 8) * 0.05, -0.2);
        this.leftHand.object3D.rotation.z = -0.5;
        this.rightHand.object3D.rotation.z = 0.5;
      }
      else if (state === 'incorrect') {
        // Hands down, face drooping
        this.leftHand.object3D.position.set(-0.35, -0.4, -0.1);
        this.rightHand.object3D.position.set(0.35, -0.4, -0.1);
        this.leftHand.object3D.rotation.set(0, 0, 0.2);
        this.rightHand.object3D.rotation.set(0, 0, -0.2);
      }
    }
  }
});

// 4. Glowing Neon Flicker Component
AFRAME.registerComponent('neon-flicker', {
  schema: {
    intensityMin: { type: 'number', default: 0.6 },
    intensityMax: { type: 'number', default: 1.2 },
    probability: { type: 'number', default: 0.05 }
  },

  init: function () {
    this.threeLight = null;
    this.initialIntensity = 1.0;
    this.resolved = false;
  },

  tick: function () {
    // Lazy resolve: wait for three.js light to be ready
    if (!this.resolved) {
      this.threeLight = this.el.getObject3D('light');
      if (!this.threeLight) return;
      this.initialIntensity = this.threeLight.intensity;
      this.resolved = true;
    }

    if (Math.random() < this.data.probability) {
      var flickerIntensity = this.data.intensityMin + Math.random() * (this.data.intensityMax - this.data.intensityMin);
      this.threeLight.intensity = this.initialIntensity * flickerIntensity;
    } else {
      this.threeLight.intensity = this.initialIntensity;
    }
  }
});

// 5. Room Collision Boundaries Component
AFRAME.registerComponent('room-boundaries', {
  init: function () {
    this.lastPosition = new THREE.Vector3();
    this.lastPosition.copy(this.el.object3D.position);
    
    // Set of collision boxes for classroom furniture
    this.obstacles = [
      // Teacher's Desk
      { minX: -1.2, maxX: 1.2, minZ: -4.6, maxZ: -3.4 },
      // Student Desks (Row 1)
      { minX: -2.8, maxX: -1.2, minZ: -1.9, maxZ: -0.6 },
      { minX: 1.2, maxX: 2.8, minZ: -1.9, maxZ: -0.6 },
      // Row 2
      { minX: -2.8, maxX: -1.2, minZ: 0.6, maxZ: 1.9 },
      { minX: 1.2, maxX: 2.8, minZ: 0.6, maxZ: 1.9 },
      // Row 3
      { minX: -2.8, maxX: -1.2, minZ: 3.1, maxZ: 4.4 },
      { minX: 1.2, maxX: 2.8, minZ: 3.1, maxZ: 4.4 },
      // Bookshelves/Cabinets (Back/Corners)
      { minX: -7.8, maxX: -5.8, minZ: 2.8, maxZ: 4.2 }, // Bookshelf left
      { minX: 5.8, maxX: 7.8, minZ: 2.8, maxZ: 4.2 }   // Bookshelf right
    ];
  },

  tick: function () {
    // Don't apply collision while sitting — camera is manually positioned
    if (window.currentlySitting) return;

    var pos = this.el.object3D.position;

    // Room boundaries (Floor plane is 20 wide [-10 to 10] and 16 deep [-10 to 6])
    var minRoomX = -9.4;
    var maxRoomX = 9.4;
    var minRoomZ = -9.4;
    var maxRoomZ = 5.4;

    var collided = false;

    // Clamp camera position inside room
    if (pos.x < minRoomX) { pos.x = minRoomX; collided = true; }
    if (pos.x > maxRoomX) { pos.x = maxRoomX; collided = true; }
    if (pos.z < minRoomZ) { pos.z = minRoomZ; collided = true; }
    if (pos.z > maxRoomZ) { pos.z = maxRoomZ; collided = true; }

    // Check collision obstacles
    for (var i = 0; i < this.obstacles.length; i++) {
      var obs = this.obstacles[i];
      if (pos.x > obs.minX && pos.x < obs.maxX && pos.z > obs.minZ && pos.z < obs.maxZ) {
        // Collided, bounce back to last valid frame position
        pos.copy(this.lastPosition);
        collided = true;
        break;
      }
    }

    if (!collided) {
      this.lastPosition.copy(pos);
    }
  }
});

// 6. Sit Interaction Component (Fixed POV + Interaction Hierarchy)
AFRAME.registerComponent('sit-trigger', {
  schema: {
    cameraRig: { type: 'selector', default: '#camera' },
    sitPos: { type: 'vec3' },
    standPos: { type: 'vec3' }
  },

  init: function () {
    this.el.classList.add('clickable');
    this.isSitting = false;
    
    this.onClick = this.onClick.bind(this);
    this.onMouseEnter = this.onMouseEnter.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);
    
    this.el.addEventListener('click', this.onClick);
    this.el.addEventListener('mouseenter', this.onMouseEnter);
    this.el.addEventListener('mouseleave', this.onMouseLeave);
    
    this.promptEl = document.querySelector('#interaction-prompt');
    this.reticleEl = document.querySelector('#reticle');
  },

  onMouseEnter: function () {
    // Don't show sit prompt if: already sitting, or teacher is currently hovered
    if (window.currentlySitting) return;
    if (window._teacherHovered) return;

    if (this.reticleEl) this.reticleEl.classList.add('hovering');
    if (this.promptEl) {
      this.promptEl.innerHTML = `<span class="key-badge">Klik</span> Duduk di Kursi`;
      this.promptEl.classList.add('visible');
    }
  },

  onMouseLeave: function () {
    // Only remove prompt if the teacher component isn't currently showing its own
    if (!window._teacherHovered) {
      if (this.reticleEl) this.reticleEl.classList.remove('hovering');
      if (this.promptEl) this.promptEl.classList.remove('visible');
    }
  },

  onClick: function () {
    // Don't allow sitting if already sitting or if teacher is hovered
    if (window.currentlySitting) return;
    if (window._teacherHovered) return;
    this.sitDown();
  },

  sitDown: function () {
    var rig = this.data.cameraRig;
    if (!rig) return;
    
    window.currentlySitting = this;
    this.isSitting = true;
    
    // Disable WASD controls to prevent movement
    rig.setAttribute('wasd-controls', 'enabled', false);
    
    // Target sit position
    var targetSit = this.data.sitPos;
    
    // === CRITICAL FIX: Force-sync both object3D.position AND A-Frame component state ===
    // 1. Set via setAttribute (updates A-Frame internal state)
    rig.setAttribute('position', { x: targetSit.x, y: targetSit.y, z: targetSit.z });
    
    // 2. Also directly set object3D position (ensures three.js is in sync)
    rig.object3D.position.set(targetSit.x, targetSit.y, targetSit.z);
    
    // 3. Force the room-boundaries component to update its lastPosition
    if (rig.components['room-boundaries']) {
      rig.components['room-boundaries'].lastPosition.set(targetSit.x, targetSit.y, targetSit.z);
    }
    
    // Direct camera view TOWARD the teacher (position 0, y, -4.5)
    var lookControls = rig.components['look-controls'];
    if (lookControls) {
      lookControls.pitchObject.rotation.x = 0.05; // Slightly look down
      // Calculate yaw angle: in three.js, rotation.y=0 means facing -Z.
      // To face direction (dx, dz), use atan2(-dx, -dz)
      var dx = 0 - targetSit.x;       // teacher.x - sit.x
      var dz = -4.5 - targetSit.z;     // teacher.z - sit.z
      var angle = Math.atan2(-dx, -dz); // Negate to convert to camera-forward coords
      lookControls.yawObject.rotation.y = angle;
    }
    
    if (this.promptEl) this.promptEl.classList.remove('visible');
    if (this.reticleEl) this.reticleEl.classList.remove('hovering');
    
    // Show stand overlay UI
    var sitOverlay = document.querySelector('#sit-overlay');
    if (sitOverlay) {
      sitOverlay.classList.add('visible');
    }
    
    if (typeof Synth !== 'undefined') Synth.playChime();
    
    this.onKeyDown = this.onKeyDown.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    
    // Continuously force position while sitting (prevents drift from controls)
    this._enforceSitInterval = setInterval(() => {
      if (this.isSitting && rig) {
        rig.object3D.position.set(targetSit.x, targetSit.y, targetSit.z);
      }
    }, 50);
  },

  standUp: function () {
    var rig = this.data.cameraRig;
    if (!rig) return;
    
    this.isSitting = false;
    window.currentlySitting = null;
    
    // Clear the enforcement interval
    if (this._enforceSitInterval) {
      clearInterval(this._enforceSitInterval);
      this._enforceSitInterval = null;
    }
    
    var standP = this.data.standPos;
    
    // Re-enable WASD controls BEFORE setting position
    rig.setAttribute('wasd-controls', 'enabled', true);
    
    // Set stand position via both methods for full sync
    rig.setAttribute('position', { x: standP.x, y: standP.y, z: standP.z });
    rig.object3D.position.set(standP.x, standP.y, standP.z);
    
    // Update room-boundaries lastPosition
    if (rig.components['room-boundaries']) {
      rig.components['room-boundaries'].lastPosition.set(standP.x, standP.y, standP.z);
    }
    
    var sitOverlay = document.querySelector('#sit-overlay');
    if (sitOverlay) {
      sitOverlay.classList.remove('visible');
    }
    
    window.removeEventListener('keydown', this.onKeyDown);
    if (typeof Synth !== 'undefined') Synth.playTick();
  },

  onKeyDown: function (e) {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      this.standUp();
    }
  }
});
