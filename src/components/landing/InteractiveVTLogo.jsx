import React, { useEffect, useRef } from 'react'
import vistaLogo from '../../assets/vista-logo.jpg'

import {
  buildVTMesh,
  sampleLogoParticles,
} from './vtMeshBuilder'


/* ==========================================================================
   VT MESH — VERTEX SHADER
   ========================================================================== */

const MESH_VERTEX_SRC = `
  attribute vec3 a_pos;
  attribute vec2 a_uv;
  attribute float a_energy;

  uniform vec2 u_canvasSize;
  uniform vec2 u_centerOffset;

  uniform float u_rotX;
  uniform float u_rotY;
  uniform float u_focal;

  varying vec2 v_uv;
  varying float v_energy;

  void main() {
    float cy = cos(u_rotY);
    float sy = sin(u_rotY);

    float cx = cos(u_rotX);
    float sx = sin(u_rotX);

    float x1 =
      a_pos.x * cy +
      a_pos.z * sy;

    float z1 =
      -a_pos.x * sy +
      a_pos.z * cy;

    float y2 =
      a_pos.y * cx -
      z1 * sx;

    float z2 =
      a_pos.y * sx +
      z1 * cx;

    float perspective =
      u_focal /
      max(
        60.0,
        u_focal - z2
      );

    float screenX =
      u_centerOffset.x +
      x1 * perspective;

    float screenY =
      u_centerOffset.y +
      y2 * perspective;

    vec2 clip = vec2(
      (screenX / u_canvasSize.x) * 2.0 - 1.0,
      1.0 - (screenY / u_canvasSize.y) * 2.0
    );

    gl_Position =
      vec4(
        clip,
        0.0,
        1.0
      );

    v_uv = a_uv;
    v_energy = a_energy;
  }
`


/* ==========================================================================
   VT MESH — FRAGMENT SHADER
   ========================================================================== */

const MESH_FRAGMENT_SRC = `
  precision mediump float;

  uniform sampler2D u_texture;

  uniform float u_dissolve;
  uniform float u_fade;
  uniform float u_lightMode;

  varying vec2 v_uv;
  varying float v_energy;


  float hash21(vec2 p) {
    p = fract(
      p *
      vec2(
        123.34,
        456.21
      )
    );

    p += dot(
      p,
      p + 45.32
    );

    return fract(
      p.x * p.y
    );
  }


  void main() {
    vec4 tex =
      texture2D(
        u_texture,
        v_uv
      );

    float luma =
      dot(
        tex.rgb,
        vec3(
          0.299,
          0.587,
          0.114
        )
      );

    /*
     * Remove the black source-image
     * background.
     */
    float logoAlpha =
      smoothstep(
        0.05,
        0.34,
        luma
      );

    if (logoAlpha < 0.01) {
      discard;
    }


    /*
     * Pixel-cell dissolve.
     */
    float cell =
      hash21(
        floor(
          v_uv * 220.0
        )
      );

    float threshold =
      mix(
        -0.22,
        1.08,
        u_dissolve
      );

    float dissolveMask =
      u_dissolve <= 0.001
        ? 1.0
        : (
          1.0 -
          smoothstep(
            cell - 0.14,
            cell + 0.06,
            threshold
          )
        );


    float alpha =
      logoAlpha *
      dissolveMask *
      u_fade;


    if (alpha < 0.01) {
      discard;
    }


    /*
     * Adaptive logo ink.
     */
    vec3 lightInk =
      vec3(
        0.067,
        0.067,
        0.067
      );

    vec3 darkInk =
      tex.rgb;

    vec3 baseCol =
      mix(
        darkInk,
        lightInk,
        u_lightMode
      );


    /*
     * Vista orange interaction energy.
     */
    vec3 brandOrange =
      vec3(
        0.957,
        0.467,
        0.129
      );

    float activeBoost =
      clamp(
        v_energy * 0.72 +
        u_dissolve * 0.42,
        0.0,
        1.0
      );

    vec3 finalCol =
      mix(
        baseCol,
        brandOrange,
        activeBoost * 0.7
      );


    gl_FragColor =
      vec4(
        finalCol,
        alpha
      );
  }
`


/* ==========================================================================
   PARTICLES — VERTEX SHADER
   ========================================================================== */

const PARTICLE_VERTEX_SRC = `
  attribute vec2 a_pos;
  attribute float a_size;
  attribute float a_alpha;
  attribute float a_colorMode;

  uniform vec2 u_canvasSize;
  uniform vec2 u_centerOffset;
  uniform float u_dpr;

  varying float v_alpha;
  varying float v_colorMode;


  void main() {
    vec2 screenPosition =
      u_centerOffset +
      a_pos;


    vec2 clip =
      vec2(
        (
          screenPosition.x /
          u_canvasSize.x
        ) * 2.0 - 1.0,

        1.0 -
        (
          screenPosition.y /
          u_canvasSize.y
        ) * 2.0
      );


    gl_Position =
      vec4(
        clip,
        0.0,
        1.0
      );


    gl_PointSize =
      a_size *
      u_dpr;


    v_alpha =
      a_alpha;

    v_colorMode =
      a_colorMode;
  }
`


/* ==========================================================================
   PARTICLES — FRAGMENT SHADER
   ========================================================================== */

const PARTICLE_FRAGMENT_SRC = `
  precision mediump float;

  varying float v_alpha;
  varying float v_colorMode;


  void main() {
    vec2 point =
      gl_PointCoord -
      vec2(0.5);


    float distanceFromCenter =
      length(point);


    if (distanceFromCenter > 0.5) {
      discard;
    }


    /*
     * Soft circular particle.
     */
    float edge =
      1.0 -
      smoothstep(
        0.16,
        0.5,
        distanceFromCenter
      );


    vec3 charcoal =
      vec3(
        0.067,
        0.067,
        0.067
      );


    vec3 orange =
      vec3(
        0.957,
        0.467,
        0.129
      );


    vec3 softGrey =
      vec3(
        0.48,
        0.48,
        0.48
      );


    vec3 color =
      charcoal;


    if (v_colorMode > 1.5) {
      color =
        softGrey;
    } else if (v_colorMode > 0.5) {
      color =
        orange;
    }


    gl_FragColor =
      vec4(
        color,
        v_alpha * edge
      );
  }
`


/* ==========================================================================
   WEBGL HELPERS
   ========================================================================== */

function compileShader(
  gl,
  type,
  source
) {
  const shader =
    gl.createShader(type)

  if (!shader) {
    return null
  }


  gl.shaderSource(
    shader,
    source
  )


  gl.compileShader(
    shader
  )


  if (
    !gl.getShaderParameter(
      shader,
      gl.COMPILE_STATUS
    )
  ) {
    console.error(
      'VT shader error:',
      gl.getShaderInfoLog(shader)
    )

    gl.deleteShader(
      shader
    )

    return null
  }


  return shader
}


function createProgram(
  gl,
  vertexSource,
  fragmentSource
) {
  const vertexShader =
    compileShader(
      gl,
      gl.VERTEX_SHADER,
      vertexSource
    )


  const fragmentShader =
    compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      fragmentSource
    )


  if (
    !vertexShader ||
    !fragmentShader
  ) {
    return null
  }


  const program =
    gl.createProgram()


  if (!program) {
    return null
  }


  gl.attachShader(
    program,
    vertexShader
  )


  gl.attachShader(
    program,
    fragmentShader
  )


  gl.linkProgram(
    program
  )


  if (
    !gl.getProgramParameter(
      program,
      gl.LINK_STATUS
    )
  ) {
    console.error(
      'VT WebGL link error:',
      gl.getProgramInfoLog(program)
    )

    gl.deleteProgram(
      program
    )

    return null
  }


  gl.deleteShader(
    vertexShader
  )

  gl.deleteShader(
    fragmentShader
  )


  return program
}


function clamp(
  value,
  min,
  max
) {
  return Math.max(
    min,
    Math.min(
      max,
      value
    )
  )
}


function smoothstep(
  edge0,
  edge1,
  value
) {
  if (edge0 === edge1) {
    return value < edge0
      ? 0
      : 1
  }


  const t =
    clamp(
      (
        value -
        edge0
      ) /
      (
        edge1 -
        edge0
      ),
      0,
      1
    )


  return (
    t *
    t *
    (
      3 -
      2 * t
    )
  )
}


/* ==========================================================================
   COMPONENT
   ========================================================================== */

export default function InteractiveVTLogo({
  pointerStateRef,
  scrollProgressRef,
  revealProgressRef,
  journeyProgressRef,
  introTargetRef,
  heroTargetRef,
  mode = 'intro',
  tone = 'light',
}) {
  const stageRef =
    useRef(null)

  const canvasRef =
    useRef(null)


  useEffect(() => {
    const stage =
      stageRef.current

    const canvas =
      canvasRef.current


    if (
      !stage ||
      !canvas
    ) {
      return
    }


    /* ======================================================================
       WEBGL CONTEXT
       ====================================================================== */

    const gl =
      canvas.getContext(
        'webgl',
        {
          alpha: true,
          antialias: true,
          premultipliedAlpha: false,
          preserveDrawingBuffer: true,
        }
      )


    if (!gl) {
      return
    }


    /* ======================================================================
       PROGRAMS
       ====================================================================== */

    const meshProgram =
      createProgram(
        gl,
        MESH_VERTEX_SRC,
        MESH_FRAGMENT_SRC
      )


    const particleProgram =
      createProgram(
        gl,
        PARTICLE_VERTEX_SRC,
        PARTICLE_FRAGMENT_SRC
      )


    if (
      !meshProgram ||
      !particleProgram
    ) {
      return
    }


    /* ======================================================================
       VT MESH
       ====================================================================== */

    const mesh =
      buildVTMesh()


    const numVertices =
      mesh.vertices.length


    const positionArray =
      new Float32Array(
        numVertices * 3
      )


    const uvArray =
      new Float32Array(
        numVertices * 2
      )


    const energyArray =
      new Float32Array(
        numVertices
      )


    for (
      let index = 0;
      index < numVertices;
      index++
    ) {
      uvArray[
        index * 2
      ] =
        mesh.vertices[
          index
        ].texU


      uvArray[
        index * 2 + 1
      ] =
        mesh.vertices[
          index
        ].texV
    }


    /* ======================================================================
       MESH BUFFERS
       ====================================================================== */

    const positionBuffer =
      gl.createBuffer()


    const uvBuffer =
      gl.createBuffer()


    const energyBuffer =
      gl.createBuffer()


    const indexBuffer =
      gl.createBuffer()


    gl.bindBuffer(
      gl.ARRAY_BUFFER,
      uvBuffer
    )


    gl.bufferData(
      gl.ARRAY_BUFFER,
      uvArray,
      gl.STATIC_DRAW
    )


    gl.bindBuffer(
      gl.ELEMENT_ARRAY_BUFFER,
      indexBuffer
    )


    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      mesh.indices,
      gl.STATIC_DRAW
    )


    /* ======================================================================
       PARTICLE BUFFERS
       ====================================================================== */

    const particlePositionBuffer =
      gl.createBuffer()


    const particleSizeBuffer =
      gl.createBuffer()


    const particleAlphaBuffer =
      gl.createBuffer()


    const particleColorBuffer =
      gl.createBuffer()


    let particles = []


    let particlePositionArray =
      new Float32Array(0)


    let particleSizeArray =
      new Float32Array(0)


    let particleAlphaArray =
      new Float32Array(0)


    let particleColorArray =
      new Float32Array(0)


    /* ======================================================================
       TEXTURE
       ====================================================================== */

    const texture =
      gl.createTexture()


    gl.bindTexture(
      gl.TEXTURE_2D,
      texture
    )


    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      gl.CLAMP_TO_EDGE
    )


    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_T,
      gl.CLAMP_TO_EDGE
    )


    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR
    )


    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MAG_FILTER,
      gl.LINEAR
    )


    let imageLoaded =
      false


    /* ======================================================================
       REDUCED MOTION
       ====================================================================== */

    const motionQuery =
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      )


    let prefersReducedMotion =
      motionQuery.matches


    /* ======================================================================
       RUNTIME STATE
       ====================================================================== */

    let stageWidth =
      420


    let stageHeight =
      282


    let canvasWidth =
      420


    let canvasHeight =
      282


    let dpr =
      Math.min(
        window.devicePixelRatio ||
        1,
        2
      )


    let animationFrameId =
      null


    let rotationX =
      0


    let rotationY =
      0


    let smoothedScrollProgress =
      0


    let smoothedRevealProgress =
      mode === 'hero'
        ? 0
        : 1


    let smoothedJourneyProgress =
      0


    let lastTime =
      performance.now()


    /* ======================================================================
       ORIGINAL VT SPRING STATE
       ====================================================================== */

    const vertexState =
      mesh.vertices.map(
        (
          vertex,
          index
        ) => ({
          ...vertex,

          ox: 0,
          oy: 0,
          oz: 0,

          vx: 0,
          vy: 0,
          vz: 0,

          energy: 0,

          phase:
            index * 0.43,
        })
      )


    /* ======================================================================
       DIMENSIONS
       ====================================================================== */

    const updateDimensions =
      () => {
        const stageRect =
          stage.getBoundingClientRect()


        const canvasRect =
          canvas.getBoundingClientRect()


        stageWidth =
          Math.max(
            180,
            stage.offsetWidth ||
            stageRect.width ||
            420
          )


        stageHeight =
          Math.max(
            120,
            stage.offsetHeight ||
            stageRect.height ||
            282
          )


        canvasWidth =
          Math.max(
            180,
            canvas.offsetWidth ||
            canvasRect.width ||
            stageWidth
          )


        canvasHeight =
          Math.max(
            120,
            canvas.offsetHeight ||
            canvasRect.height ||
            stageHeight
          )


        dpr =
          Math.min(
            window.devicePixelRatio ||
            1,
            2
          )


        canvas.width =
          Math.floor(
            canvasWidth * dpr
          )


        canvas.height =
          Math.floor(
            canvasHeight * dpr
          )


        gl.viewport(
          0,
          0,
          canvas.width,
          canvas.height
        )
      }


    /* ======================================================================
       MESH LOCATIONS
       ====================================================================== */

    const meshLocations = {
      position:
        gl.getAttribLocation(
          meshProgram,
          'a_pos'
        ),

      uv:
        gl.getAttribLocation(
          meshProgram,
          'a_uv'
        ),

      energy:
        gl.getAttribLocation(
          meshProgram,
          'a_energy'
        ),

      canvasSize:
        gl.getUniformLocation(
          meshProgram,
          'u_canvasSize'
        ),

      centerOffset:
        gl.getUniformLocation(
          meshProgram,
          'u_centerOffset'
        ),

      rotationX:
        gl.getUniformLocation(
          meshProgram,
          'u_rotX'
        ),

      rotationY:
        gl.getUniformLocation(
          meshProgram,
          'u_rotY'
        ),

      focal:
        gl.getUniformLocation(
          meshProgram,
          'u_focal'
        ),

      texture:
        gl.getUniformLocation(
          meshProgram,
          'u_texture'
        ),

      dissolve:
        gl.getUniformLocation(
          meshProgram,
          'u_dissolve'
        ),

      fade:
        gl.getUniformLocation(
          meshProgram,
          'u_fade'
        ),

      lightMode:
        gl.getUniformLocation(
          meshProgram,
          'u_lightMode'
        ),
    }


    /* ======================================================================
       PARTICLE LOCATIONS
       ====================================================================== */

    const particleLocations = {
      position:
        gl.getAttribLocation(
          particleProgram,
          'a_pos'
        ),

      size:
        gl.getAttribLocation(
          particleProgram,
          'a_size'
        ),

      alpha:
        gl.getAttribLocation(
          particleProgram,
          'a_alpha'
        ),

      colorMode:
        gl.getAttribLocation(
          particleProgram,
          'a_colorMode'
        ),

      canvasSize:
        gl.getUniformLocation(
          particleProgram,
          'u_canvasSize'
        ),

      centerOffset:
        gl.getUniformLocation(
          particleProgram,
          'u_centerOffset'
        ),

      dpr:
        gl.getUniformLocation(
          particleProgram,
          'u_dpr'
        ),
    }


    /* ======================================================================
       IMAGE LOAD
       ====================================================================== */

    const image =
      new Image()


    image.onload = () => {
      gl.bindTexture(
        gl.TEXTURE_2D,
        texture
      )


      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image
      )


      /*
       * Sample the ORIGINAL Vista image.
       * The particles therefore originate
       * from the actual VT shape.
       */
      particles =
        sampleLogoParticles(
          image
        )


      particlePositionArray =
        new Float32Array(
          particles.length * 2
        )


      particleSizeArray =
        new Float32Array(
          particles.length
        )


      particleAlphaArray =
        new Float32Array(
          particles.length
        )


      particleColorArray =
        new Float32Array(
          particles.length
        )


      imageLoaded =
        true


      if (
        prefersReducedMotion
      ) {
        render(
          performance.now()
        )
      }
    }


    image.src =
      vistaLogo


    /* ======================================================================
       RENDER
       ====================================================================== */

    const render = (now) => {
      const deltaTime =
        Math.min(
          (
            now -
            lastTime
          ) /
          1000,
          0.05
        )


      lastTime =
        now


      const time =
        now * 0.001


      const stepScale =
        deltaTime * 60


      /* --------------------------------------------------------------------
         PROGRESS + SHARED JOURNEY POSITION
         -------------------------------------------------------------------- */

      const targetScrollProgress =
        clamp(
          scrollProgressRef?.current ?? 0,
          0,
          1
        )


      const targetRevealProgress =
        clamp(
          revealProgressRef?.current ??
          (mode === 'hero' ? 0 : 1),
          0,
          1
        )


      const targetJourneyProgress =
        clamp(
          journeyProgressRef?.current ?? 0,
          0,
          1
        )


      if (prefersReducedMotion) {
        smoothedScrollProgress = targetScrollProgress
        smoothedRevealProgress = targetRevealProgress
        smoothedJourneyProgress = targetJourneyProgress
      } else {
        const scrollLerp =
          1 - Math.exp(-14 * deltaTime)

        const revealLerp =
          1 - Math.exp(-12 * deltaTime)

        const journeyLerp =
          1 - Math.exp(-10 * deltaTime)

        smoothedScrollProgress +=
          (targetScrollProgress - smoothedScrollProgress) * scrollLerp

        smoothedRevealProgress +=
          (targetRevealProgress - smoothedRevealProgress) * revealLerp

        smoothedJourneyProgress +=
          (targetJourneyProgress - smoothedJourneyProgress) * journeyLerp
      }


      const scrollP = smoothedScrollProgress
      const revealP = smoothedRevealProgress
      const journeyP = smoothedJourneyProgress


      /* --------------------------------------------------------------------
         STAGE / TARGET POSITION
         -------------------------------------------------------------------- */

      const stageRect =
        stage.getBoundingClientRect()

      const canvasRect =
        canvas.getBoundingClientRect()


      let centerOffsetX =
        stageRect.left +
        stageRect.width * 0.5 -
        canvasRect.left

      let centerOffsetY =
        stageRect.top +
        stageRect.height * 0.5 -
        canvasRect.top

      let visualWidth = stageWidth
      let visualHeight = stageHeight


      /* --------------------------------------------------------------------
         INTRO / HERO / JOURNEY TIMING
         -------------------------------------------------------------------- */

      let dissolveAmount = 0
      let logoFade = 1
      let particleVisibility = 0
      let scatterProgress = 0
      let heroExitFade = 1


      if (mode === 'journey') {
        const introRect =
          introTargetRef?.current?.getBoundingClientRect()

        const heroRect =
          heroTargetRef?.current?.getBoundingClientRect()

        const travelProgress =
          smoothstep(0.28, 0.62, journeyP)

        if (introRect && heroRect) {
          const introCenterX =
            introRect.left + introRect.width * 0.5 - canvasRect.left

          const introCenterY =
            introRect.top + introRect.height * 0.5 - canvasRect.top

          const heroCenterX =
            heroRect.left + heroRect.width * 0.5 - canvasRect.left

          const heroCenterY =
            heroRect.top + heroRect.height * 0.5 - canvasRect.top

          centerOffsetX =
            introCenterX +
            (heroCenterX - introCenterX) * travelProgress

          centerOffsetY =
            introCenterY +
            (heroCenterY - introCenterY) * travelProgress

          visualWidth =
            introRect.width +
            (heroRect.width - introRect.width) * travelProgress

          visualHeight =
            introRect.height +
            (heroRect.height - introRect.height) * travelProgress
        }

        const firstDissolve =
          smoothstep(0.12, 0.30, journeyP)

        const reform =
          smoothstep(0.54, 0.74, journeyP)

        const secondDissolve =
          smoothstep(0.86, 0.98, journeyP)

        dissolveAmount =
          clamp(
            firstDissolve - reform + secondDissolve,
            0,
            1
          )

        const introLogoFade =
          1 - smoothstep(0.20, 0.34, journeyP)

        const heroLogoFade =
          smoothstep(0.58, 0.74, journeyP) *
          (1 - smoothstep(0.88, 0.99, journeyP))

        logoFade =
          Math.max(introLogoFade, heroLogoFade)

        const firstParticleWindow =
          smoothstep(0.13, 0.23, journeyP) *
          (1 - smoothstep(0.64, 0.78, journeyP))

        const exitParticleWindow =
          smoothstep(0.85, 0.91, journeyP) *
          (1 - smoothstep(0.96, 1.0, journeyP))

        particleVisibility =
          Math.max(firstParticleWindow, exitParticleWindow)

        const firstScatter =
          smoothstep(0.15, 0.34, journeyP) *
          (1 - smoothstep(0.50, 0.74, journeyP))

        const exitScatter =
          smoothstep(0.86, 1.0, journeyP)

        scatterProgress =
          Math.max(firstScatter, exitScatter)

        heroExitFade =
          1 - smoothstep(0.88, 1.0, journeyP)
      } else if (mode === 'hero') {
        const reformProgress =
          smoothstep(0.08, 0.76, revealP)

        dissolveAmount =
          1 - reformProgress

        logoFade =
          smoothstep(0.16, 0.82, revealP)

        const particleEntrance =
          smoothstep(0.015, 0.18, revealP)

        const particleExit =
          1 - smoothstep(0.48, 0.9, revealP)

        particleVisibility =
          particleEntrance * particleExit

        scatterProgress =
          1 - smoothstep(0.05, 0.82, revealP)

        heroExitFade =
          1 - smoothstep(0.52, 0.96, scrollP)

        logoFade *= heroExitFade
        particleVisibility *= heroExitFade
      } else {
        dissolveAmount =
          smoothstep(0.10, 0.48, scrollP)

        logoFade =
          1 - smoothstep(0.30, 0.56, scrollP)

        const particleEntrance =
          smoothstep(0.12, 0.30, scrollP)

        const particleExit =
          1 - smoothstep(0.74, 0.97, scrollP)

        particleVisibility =
          particleEntrance * particleExit

        scatterProgress =
          smoothstep(0.15, 0.82, scrollP)
      }


      visualWidth =
        Math.max(180, visualWidth)

      visualHeight =
        Math.max(120, visualHeight)

      /* --------------------------------------------------------------------
         POINTER
         -------------------------------------------------------------------- */

      const pointer =
        pointerStateRef?.current ||
        {
          active: false,
          clientX: 0,
          clientY: 0,
          normX: 0,
          normY: 0,
        }


      const localMouseX =
        pointer.clientX -
        (canvasRect.left + centerOffsetX)


      const localMouseY =
        pointer.clientY -
        (canvasRect.top + centerOffsetY)


      /*
       * Pointer interaction should become
       * available once the hero VT has
       * substantially reformed.
       */
      const interactionStrength =
        mode === 'journey'
          ? (
            (1 - smoothstep(0.16, 0.30, journeyP)) +
            smoothstep(0.70, 0.80, journeyP) *
            (1 - smoothstep(0.86, 0.96, journeyP))
          )
          : mode === 'hero'
            ? smoothstep(0.52, 0.86, revealP) * heroExitFade
            : 1 - smoothstep(0.18, 0.44, scrollP)


      /* --------------------------------------------------------------------
         IDLE TILT
         -------------------------------------------------------------------- */

      const idleTiltY =
        prefersReducedMotion
          ? 0
          : Math.sin(
            time * 0.62
          ) *
          0.068 *
          logoFade


      const idleTiltX =
        prefersReducedMotion
          ? 0
          : Math.cos(
            time * 0.48
          ) *
          0.046 *
          logoFade


      const targetRotationY =
        pointer.active &&
          !prefersReducedMotion
          ? clamp(
            pointer.normX * 0.22,
            -0.24,
            0.24
          ) *
          interactionStrength +
          idleTiltY * 0.35
          : idleTiltY


      const targetRotationX =
        pointer.active &&
          !prefersReducedMotion
          ? clamp(
            -pointer.normY * 0.17,
            -0.19,
            0.19
          ) *
          interactionStrength +
          idleTiltX * 0.35
          : idleTiltX


      const tiltLerp =
        1 -
        Math.exp(
          -5.5 *
          deltaTime
        )


      rotationX +=
        (
          targetRotationX -
          rotationX
        ) *
        tiltLerp


      rotationY +=
        (
          targetRotationY -
          rotationY
        ) *
        tiltLerp


      /* --------------------------------------------------------------------
         VT SPRING PHYSICS
         -------------------------------------------------------------------- */

      const influenceRadius =
        visualWidth * 0.46


      const maxPull =
        visualWidth * 0.055


      for (
        let index = 0;
        index < numVertices;
        index++
      ) {
        const vertex =
          vertexState[
          index
          ]


        const baseX =
          (
            vertex.u -
            0.5
          ) *
          visualWidth


        const baseY =
          (
            vertex.v -
            0.5
          ) *
          visualHeight


        const baseZ =
          (
            vertex.z /
            40
          ) *
          (
            visualWidth *
            0.052
          )


        let targetOffsetX =
          0


        let targetOffsetY =
          0


        let targetOffsetZ =
          0


        let targetEnergy =
          0


        if (
          vertex.isNode
        ) {
          const idleZ =
            prefersReducedMotion
              ? 0
              : Math.sin(
                time * 1.35 +
                vertex.phase
              ) *
              (
                visualWidth *
                0.008
              )


          const idleY =
            prefersReducedMotion
              ? 0
              : Math.cos(
                time * 0.95 +
                vertex.phase
              ) *
              (
                visualWidth *
                0.0025
              )


          targetOffsetY =
            idleY


          targetOffsetZ =
            idleZ


          if (
            pointer.active &&
            !prefersReducedMotion &&
            interactionStrength > 0.01
          ) {
            const dx =
              localMouseX -
              baseX


            const dy =
              localMouseY -
              baseY


            const distance =
              Math.hypot(
                dx,
                dy
              )


            if (
              distance <
              influenceRadius
            ) {
              const falloff =
                Math.pow(
                  1 -
                  distance /
                  influenceRadius,
                  1.65
                ) *
                interactionStrength *
                logoFade


              targetEnergy =
                falloff


              const inverseDistance =
                distance > 1
                  ? 1 / distance
                  : 0


              targetOffsetX =
                dx *
                inverseDistance *
                maxPull *
                falloff


              targetOffsetY +=
                dy *
                inverseDistance *
                maxPull *
                falloff


              targetOffsetZ +=
                falloff *
                (
                  visualWidth *
                  0.072
                )
            }
          }
        }


        const springK =
          0.095 *
          stepScale


        const damping =
          Math.pow(
            0.82,
            stepScale
          )


        vertex.vx =
          (
            vertex.vx +
            (
              targetOffsetX -
              vertex.ox
            ) *
            springK
          ) *
          damping


        vertex.vy =
          (
            vertex.vy +
            (
              targetOffsetY -
              vertex.oy
            ) *
            springK
          ) *
          damping


        vertex.vz =
          (
            vertex.vz +
            (
              targetOffsetZ -
              vertex.oz
            ) *
            springK
          ) *
          damping


        vertex.ox +=
          vertex.vx


        vertex.oy +=
          vertex.vy


        vertex.oz +=
          vertex.vz


        vertex.energy +=
          (
            targetEnergy -
            vertex.energy
          ) *
          (
            1 -
            Math.exp(
              -9 *
              deltaTime
            )
          )


        positionArray[
          index * 3
        ] =
          baseX +
          vertex.ox


        positionArray[
          index * 3 + 1
        ] =
          baseY +
          vertex.oy


        positionArray[
          index * 3 + 2
        ] =
          baseZ +
          vertex.oz


        energyArray[
          index
        ] =
          vertex.energy
      }


      /* --------------------------------------------------------------------
         PARTICLE MOTION
         -------------------------------------------------------------------- */

      if (
        particles.length > 0
      ) {
        for (
          let index = 0;
          index < particles.length;
          index++
        ) {
          const particle =
            particles[
            index
            ]


          /*
           * Source position.
           */
          const baseX =
            (
              particle.u -
              0.5
            ) *
            visualWidth *
            0.94


          const baseY =
            (
              particle.v -
              0.5
            ) *
            visualHeight *
            0.94


          /*
           * Each particle receives a
           * slightly delayed movement.
           */
          const delayedScatter =
            smoothstep(
              particle.delay,
              Math.min(
                1,
                particle.delay +
                0.62
              ),
              scatterProgress
            )


          /*
           * Strong horizontal split.
           */
          const horizontalTravel =
            particle.dirX *
            visualWidth *
            0.54 *
            particle.speedMult *
            delayedScatter


          /*
           * Organic vertical separation.
           */
          const verticalTravel =
            particle.driftY *
            visualHeight *
            0.82 *
            delayedScatter


          /*
           * Small depth-like curve.
           */
          const curve =
            Math.sin(
              delayedScatter *
              Math.PI
            ) *
            particle.driftY *
            28


          /*
           * Micro floating movement.
           */
          const floatX =
            prefersReducedMotion
              ? 0
              : Math.sin(
                time * 1.8 +
                particle.phase
              ) *
              2.4 *
              particleVisibility


          const floatY =
            prefersReducedMotion
              ? 0
              : Math.cos(
                time * 1.45 +
                particle.phase
              ) *
              3 *
              particleVisibility


          particlePositionArray[
            index * 2
          ] =
            baseX +
            horizontalTravel +
            floatX


          particlePositionArray[
            index * 2 + 1
          ] =
            baseY +
            verticalTravel +
            curve +
            floatY


          /*
           * Slight particle compression
           * while reforming.
           */
          const sizeBoost =
            mode === 'hero'
              ? (
                0.9 +
                scatterProgress *
                0.22
              )
              : (
                0.88 +
                particleVisibility *
                0.28
              )


          particleSizeArray[
            index
          ] =
            particle.size *
            sizeBoost


          const travelFade =
            1 -
            delayedScatter *
            0.18


          particleAlphaArray[
            index
          ] =
            particle.baseAlpha *
            particleVisibility *
            travelFade


          /*
           * Existing 0 / 1 / 2 values:
           *
           * 0 = charcoal
           * 1 = Vista orange
           * 2 = soft grey
           */
          particleColorArray[
            index
          ] =
            particle.colorMode
        }
      }


      /* --------------------------------------------------------------------
         CLEAR FRAME
         -------------------------------------------------------------------- */

      gl.clearColor(
        0,
        0,
        0,
        0
      )


      gl.clear(
        gl.COLOR_BUFFER_BIT
      )


      gl.enable(
        gl.BLEND
      )


      /* ====================================================================
         PASS 1 — ORIGINAL TEXTURED VT
         ==================================================================== */

      if (
        imageLoaded &&
        logoFade > 0.005
      ) {
        gl.blendFunc(
          gl.SRC_ALPHA,
          gl.ONE_MINUS_SRC_ALPHA
        )


        gl.useProgram(
          meshProgram
        )


        /* Position */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          positionBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          positionArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          meshLocations.position
        )


        gl.vertexAttribPointer(
          meshLocations.position,
          3,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* UV */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          uvBuffer
        )


        gl.enableVertexAttribArray(
          meshLocations.uv
        )


        gl.vertexAttribPointer(
          meshLocations.uv,
          2,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Energy */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          energyBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          energyArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          meshLocations.energy
        )


        gl.vertexAttribPointer(
          meshLocations.energy,
          1,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Texture */

        gl.activeTexture(
          gl.TEXTURE0
        )


        gl.bindTexture(
          gl.TEXTURE_2D,
          texture
        )


        gl.uniform1i(
          meshLocations.texture,
          0
        )


        /* Uniforms */

        gl.uniform2f(
          meshLocations.canvasSize,
          canvasWidth,
          canvasHeight
        )


        gl.uniform2f(
          meshLocations.centerOffset,
          centerOffsetX,
          centerOffsetY
        )


        gl.uniform1f(
          meshLocations.rotationX,
          rotationX
        )


        gl.uniform1f(
          meshLocations.rotationY,
          rotationY
        )


        gl.uniform1f(
          meshLocations.focal,
          visualWidth * 2.15
        )


        gl.uniform1f(
          meshLocations.dissolve,
          dissolveAmount
        )


        gl.uniform1f(
          meshLocations.fade,
          logoFade
        )


        gl.uniform1f(
          meshLocations.lightMode,
          tone === 'light'
            ? 1
            : 0
        )


        /* Draw */

        gl.bindBuffer(
          gl.ELEMENT_ARRAY_BUFFER,
          indexBuffer
        )


        gl.drawElements(
          gl.TRIANGLES,
          mesh.indices.length,
          gl.UNSIGNED_SHORT,
          0
        )


        gl.disableVertexAttribArray(
          meshLocations.position
        )


        gl.disableVertexAttribArray(
          meshLocations.uv
        )


        gl.disableVertexAttribArray(
          meshLocations.energy
        )
      }


      /* ====================================================================
         PASS 2 — PARTICLE SYSTEM
         ==================================================================== */

      if (
        imageLoaded &&
        particles.length > 0 &&
        particleVisibility > 0.005
      ) {
        gl.blendFunc(
          gl.SRC_ALPHA,
          gl.ONE_MINUS_SRC_ALPHA
        )


        gl.useProgram(
          particleProgram
        )


        /* Position */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          particlePositionBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          particlePositionArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          particleLocations.position
        )


        gl.vertexAttribPointer(
          particleLocations.position,
          2,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Size */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          particleSizeBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          particleSizeArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          particleLocations.size
        )


        gl.vertexAttribPointer(
          particleLocations.size,
          1,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Alpha */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          particleAlphaBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          particleAlphaArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          particleLocations.alpha
        )


        gl.vertexAttribPointer(
          particleLocations.alpha,
          1,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Color */

        gl.bindBuffer(
          gl.ARRAY_BUFFER,
          particleColorBuffer
        )


        gl.bufferData(
          gl.ARRAY_BUFFER,
          particleColorArray,
          gl.DYNAMIC_DRAW
        )


        gl.enableVertexAttribArray(
          particleLocations.colorMode
        )


        gl.vertexAttribPointer(
          particleLocations.colorMode,
          1,
          gl.FLOAT,
          false,
          0,
          0
        )


        /* Uniforms */

        gl.uniform2f(
          particleLocations.canvasSize,
          canvasWidth,
          canvasHeight
        )


        gl.uniform2f(
          particleLocations.centerOffset,
          centerOffsetX,
          centerOffsetY
        )


        gl.uniform1f(
          particleLocations.dpr,
          dpr
        )


        /* Draw */

        gl.drawArrays(
          gl.POINTS,
          0,
          particles.length
        )


        gl.disableVertexAttribArray(
          particleLocations.position
        )


        gl.disableVertexAttribArray(
          particleLocations.size
        )


        gl.disableVertexAttribArray(
          particleLocations.alpha
        )


        gl.disableVertexAttribArray(
          particleLocations.colorMode
        )
      }


      /* --------------------------------------------------------------------
         NEXT FRAME
         -------------------------------------------------------------------- */

      if (
        !prefersReducedMotion
      ) {
        animationFrameId =
          window.requestAnimationFrame(
            render
          )
      }
    }


    /* ======================================================================
       REDUCED MOTION CHANGE
       ====================================================================== */

    const handleMotionChange =
      (event) => {
        prefersReducedMotion =
          event.matches


        if (
          animationFrameId
        ) {
          window.cancelAnimationFrame(
            animationFrameId
          )

          animationFrameId =
            null
        }


        lastTime =
          performance.now()


        render(
          lastTime
        )
      }


    /* ======================================================================
       START
       ====================================================================== */

    updateDimensions()


    render(
      lastTime
    )


    const resizeObserver =
      new ResizeObserver(
        () => {
          updateDimensions()


          if (
            prefersReducedMotion
          ) {
            render(
              performance.now()
            )
          }
        }
      )


    resizeObserver.observe(
      stage
    )


    resizeObserver.observe(
      canvas
    )


    motionQuery.addEventListener(
      'change',
      handleMotionChange
    )


    /* ======================================================================
       CLEANUP
       ====================================================================== */

    return () => {
      if (
        animationFrameId
      ) {
        window.cancelAnimationFrame(
          animationFrameId
        )
      }


      resizeObserver.disconnect()


      motionQuery.removeEventListener(
        'change',
        handleMotionChange
      )


      gl.deleteTexture(
        texture
      )


      gl.deleteBuffer(
        positionBuffer
      )


      gl.deleteBuffer(
        uvBuffer
      )


      gl.deleteBuffer(
        energyBuffer
      )


      gl.deleteBuffer(
        indexBuffer
      )


      gl.deleteBuffer(
        particlePositionBuffer
      )


      gl.deleteBuffer(
        particleSizeBuffer
      )


      gl.deleteBuffer(
        particleAlphaBuffer
      )


      gl.deleteBuffer(
        particleColorBuffer
      )


      gl.deleteProgram(
        meshProgram
      )


      gl.deleteProgram(
        particleProgram
      )
    }
  }, [
    pointerStateRef,
    scrollProgressRef,
    revealProgressRef,
    journeyProgressRef,
    introTargetRef,
    heroTargetRef,
    mode,
    tone,
  ])


  /* ==========================================================================
     MARKUP
     ========================================================================== */

  return (
    <div
      className="vt-logo-stage"
      ref={stageRef}
      data-cursor="3d"
      role="img"
      aria-label="Vista Technologies Interactive VT Logo Mark"
    >
      <canvas
        ref={canvasRef}
        className="vt-logo-canvas"
        aria-hidden="true"
      />
    </div>
  )
}