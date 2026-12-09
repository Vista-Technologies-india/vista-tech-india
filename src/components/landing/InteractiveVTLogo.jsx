import React, { useEffect, useRef } from 'react'
import vistaLogo from '../../assets/vista-logo.jpg'
import { buildVTMesh } from './vtMeshBuilder'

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

    float x1 = a_pos.x * cy + a_pos.z * sy;
    float z1 = -a_pos.x * sy + a_pos.z * cy;
    float y2 = a_pos.y * cx - z1 * sx;
    float z2 = a_pos.y * sx + z1 * cx;

    float perspective = u_focal / max(60.0, u_focal - z2);
    float sxScreen = u_centerOffset.x + x1 * perspective;
    float syScreen = u_centerOffset.y + y2 * perspective;

    vec2 clip = vec2(
      (sxScreen / u_canvasSize.x) * 2.0 - 1.0,
      1.0 - (syScreen / u_canvasSize.y) * 2.0
    );

    gl_Position = vec4(clip, 0.0, 1.0);
    v_uv = a_uv;
    v_energy = a_energy;
  }
`

const MESH_FRAGMENT_SRC = `
  precision mediump float;

  uniform sampler2D u_texture;
  uniform float u_dissolve;
  uniform float u_fade;
  uniform float u_lightMode;

  varying vec2 v_uv;
  varying float v_energy;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec4 tex = texture2D(u_texture, v_uv);
    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

    // Smoothly key out pure black background of vista-logo.jpg for full transparency
    float logoAlpha = smoothstep(0.05, 0.34, luma);
    if (logoAlpha < 0.01) discard;

    // Preserve reveal/dissolve mask
    float cell = hash21(floor(v_uv * 220.0));
    float threshold = mix(-0.22, 1.08, u_dissolve);
    float dissolveMask = u_dissolve <= 0.001
      ? 1.0
      : (1.0 - smoothstep(cell - 0.14, cell + 0.06, threshold));
    float alpha = logoAlpha * dissolveMask * u_fade;
    if (alpha < 0.01) discard;

    // Clean adaptive ink: #111111 on light backgrounds, #FFFFFF on dark backgrounds
    vec3 lightInk = vec3(0.067, 0.067, 0.067);
    vec3 darkInk = tex.rgb;
    vec3 baseCol = mix(darkInk, lightInk, u_lightMode);

    // Subtle brand orange emphasis on cursor proximity
    vec3 brandOrange = vec3(0.957, 0.467, 0.129);
    float activeBoost = clamp(v_energy * 0.72 + u_dissolve * 0.45, 0.0, 1.0);
    vec3 finalCol = mix(baseCol, brandOrange, activeBoost * 0.72);

    gl_FragColor = vec4(finalCol, alpha);
  }
`

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val))
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export default function InteractiveVTLogo({
  pointerStateRef,
  scrollProgressRef,
  tone = 'light',
}) {
  const stageRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) return

    const meshProg = createProgram(gl, MESH_VERTEX_SRC, MESH_FRAGMENT_SRC)
    if (!meshProg) return

    const mesh = buildVTMesh()
    const numVerts = mesh.vertices.length

    // Interleaved or separate dynamic vertex arrays for WebGL mesh
    const posArray = new Float32Array(numVerts * 3)
    const uvArray = new Float32Array(numVerts * 2)
    const energyArray = new Float32Array(numVerts)

    for (let i = 0; i < numVerts; i++) {
      uvArray[i * 2] = mesh.vertices[i].texU
      uvArray[i * 2 + 1] = mesh.vertices[i].texV
    }

    const posBuffer = gl.createBuffer()
    const uvBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, uvArray, gl.STATIC_DRAW)

    const energyBuffer = gl.createBuffer()
    const indexBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)

    // Upload original attached Vista Technologies logo directly as WebGL texture
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    let imageLoaded = false

    const img = new Image()
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      imageLoaded = true
      if (prefersReducedMotion) {
        render(performance.now())
      }
    }
    img.src = vistaLogo

    // Per-vertex spring physics state
    const vertexState = mesh.vertices.map((v, idx) => ({
      ...v,
      ox: 0,
      oy: 0,
      oz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      energy: 0,
      phase: idx * 0.43,
    }))

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let prefersReducedMotion = motionQuery.matches

    let stageW = 420
    let stageH = 282
    let canvasW = window.innerWidth
    let canvasH = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let rafId = null
    let rotX = 0
    let rotY = 0
    let smoothedScrollP = 0
    let lastTime = performance.now()

    const updateDimensions = () => {
      const sRect = stage.getBoundingClientRect()
      const cRect = canvas.getBoundingClientRect()
      stageW = Math.max(180, stage.offsetWidth || sRect.width || 420)
      stageH = Math.max(120, stage.offsetHeight || sRect.height || 282)
      canvasW = Math.max(320, canvas.offsetWidth || cRect.width || window.innerWidth)
      canvasH = Math.max(320, canvas.offsetHeight || cRect.height || window.innerHeight)

      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(canvasW * dpr)
      canvas.height = Math.floor(canvasH * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const meshLocs = {
      pos: gl.getAttribLocation(meshProg, 'a_pos'),
      uv: gl.getAttribLocation(meshProg, 'a_uv'),
      energy: gl.getAttribLocation(meshProg, 'a_energy'),
      canvasSize: gl.getUniformLocation(meshProg, 'u_canvasSize'),
      centerOffset: gl.getUniformLocation(meshProg, 'u_centerOffset'),
      rotX: gl.getUniformLocation(meshProg, 'u_rotX'),
      rotY: gl.getUniformLocation(meshProg, 'u_rotY'),
      focal: gl.getUniformLocation(meshProg, 'u_focal'),
      texture: gl.getUniformLocation(meshProg, 'u_texture'),
      dissolve: gl.getUniformLocation(meshProg, 'u_dissolve'),
      fade: gl.getUniformLocation(meshProg, 'u_fade'),
      lightMode: gl.getUniformLocation(meshProg, 'u_lightMode'),
    }

    const render = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const t = now * 0.001
      const stepScale = dt * 60

      const targetScrollP = clamp(scrollProgressRef?.current ?? 0, 0, 1)
      if (prefersReducedMotion) {
        smoothedScrollP = targetScrollP
      } else {
        smoothedScrollP += (targetScrollP - smoothedScrollP) * (1 - Math.exp(-15 * dt))
      }
      const p = smoothedScrollP

      const stageRect = stage.getBoundingClientRect()
      const canvasRect = canvas.getBoundingClientRect()
      const centerOffsetX = stageRect.left + stageRect.width * 0.5 - canvasRect.left
      const centerOffsetY = stageRect.top + stageRect.height * 0.5 - canvasRect.top

      const dissolveAmount = smoothstep(0.04, 0.42, p)
      const logoFade = 1 - smoothstep(0.08, 0.44, p)

      const pointer = pointerStateRef?.current || {
        active: false,
        clientX: 0,
        clientY: 0,
        normX: 0,
        normY: 0,
      }

      const localMouseX = pointer.clientX - (stageRect.left + stageRect.width * 0.5)
      const localMouseY = pointer.clientY - (stageRect.top + stageRect.height * 0.5)

      const idleTiltY = prefersReducedMotion ? 0 : Math.sin(t * 0.62) * 0.068 * logoFade
      const idleTiltX = prefersReducedMotion ? 0 : Math.cos(t * 0.48) * 0.046 * logoFade

      const targetRotY =
        pointer.active && !prefersReducedMotion
          ? clamp(pointer.normX * 0.22, -0.24, 0.24) * logoFade + idleTiltY * 0.35
          : idleTiltY
      const targetRotX =
        pointer.active && !prefersReducedMotion
          ? clamp(-pointer.normY * 0.17, -0.19, 0.19) * logoFade + idleTiltX * 0.35
          : idleTiltX

      const tiltLerp = 1 - Math.exp(-5.5 * dt)
      rotX += (targetRotX - rotX) * tiltLerp
      rotY += (targetRotY - rotY) * tiltLerp

      const influenceRadius = stageW * 0.46
      const maxPull = stageW * 0.055

      // Update 3D spring displacement for every VT node vertex
      for (let i = 0; i < numVerts; i++) {
        const v = vertexState[i]
        const bx = (v.u - 0.5) * stageW
        const by = (v.v - 0.5) * stageH
        const bz = (v.z / 40) * (stageW * 0.052)

        let targetOx = 0
        let targetOy = 0
        let targetOz = 0
        let targetEnergy = 0

        if (v.isNode) {
          const idleZ = prefersReducedMotion
            ? 0
            : Math.sin(t * 1.35 + v.phase) * (stageW * 0.008)
          const idleY = prefersReducedMotion
            ? 0
            : Math.cos(t * 0.95 + v.phase) * (stageW * 0.0025)

          targetOy = idleY
          targetOz = idleZ

          if (pointer.active && !prefersReducedMotion && p < 0.28) {
            const dx = localMouseX - bx
            const dy = localMouseY - by
            const dist = Math.hypot(dx, dy)

            if (dist < influenceRadius) {
              const falloff = Math.pow(1 - dist / influenceRadius, 1.65) * logoFade
              targetEnergy = falloff
              const invDist = dist > 1 ? 1 / dist : 0
              targetOx = dx * invDist * maxPull * falloff
              targetOy += dy * invDist * maxPull * falloff
              targetOz += falloff * (stageW * 0.072)
            }
          }
        }

        const springK = 0.095 * stepScale
        const damping = Math.pow(0.82, stepScale)

        v.vx = (v.vx + (targetOx - v.ox) * springK) * damping
        v.vy = (v.vy + (targetOy - v.oy) * springK) * damping
        v.vz = (v.vz + (targetOz - v.oz) * springK) * damping

        v.ox += v.vx
        v.oy += v.vy
        v.oz += v.vz
        v.energy += (targetEnergy - v.energy) * (1 - Math.exp(-9 * dt))

        posArray[i * 3] = bx + v.ox
        posArray[i * 3 + 1] = by + v.oy
        posArray[i * 3 + 2] = bz + v.oz
        energyArray[i] = v.energy
      }

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)

      // PASS 1: Render the ONE original vista-logo.jpg 3D textured mesh
      if (imageLoaded && logoFade > 0.01) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.useProgram(meshProg)

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer)
        gl.bufferData(gl.ARRAY_BUFFER, posArray, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(meshLocs.pos)
        gl.vertexAttribPointer(meshLocs.pos, 3, gl.FLOAT, false, 0, 0)

        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer)
        gl.enableVertexAttribArray(meshLocs.uv)
        gl.vertexAttribPointer(meshLocs.uv, 2, gl.FLOAT, false, 0, 0)

        gl.bindBuffer(gl.ARRAY_BUFFER, energyBuffer)
        gl.bufferData(gl.ARRAY_BUFFER, energyArray, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(meshLocs.energy)
        gl.vertexAttribPointer(meshLocs.energy, 1, gl.FLOAT, false, 0, 0)

        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.uniform1i(meshLocs.texture, 0)
        gl.uniform2f(meshLocs.canvasSize, canvasW, canvasH)
        gl.uniform2f(meshLocs.centerOffset, centerOffsetX, centerOffsetY)
        gl.uniform1f(meshLocs.rotX, rotX)
        gl.uniform1f(meshLocs.rotY, rotY)
        gl.uniform1f(meshLocs.focal, stageW * 2.15)
        gl.uniform1f(meshLocs.dissolve, dissolveAmount)
        gl.uniform1f(meshLocs.fade, logoFade)
        gl.uniform1f(meshLocs.lightMode, tone === 'light' ? 1.0 : 0.0)

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)

        gl.disableVertexAttribArray(meshLocs.pos)
        gl.disableVertexAttribArray(meshLocs.uv)
        gl.disableVertexAttribArray(meshLocs.energy)
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render)
      }
    }

    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      lastTime = performance.now()
      render(lastTime)
    }

    updateDimensions()
    render(lastTime)

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions()
      if (prefersReducedMotion) {
        render(performance.now())
      }
    })
    resizeObserver.observe(stage)
    resizeObserver.observe(canvas)
    motionQuery.addEventListener('change', handleMotionChange)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      motionQuery.removeEventListener('change', handleMotionChange)
      gl.deleteTexture(texture)
      gl.deleteBuffer(posBuffer)
      gl.deleteBuffer(uvBuffer)
      gl.deleteBuffer(energyBuffer)
      gl.deleteBuffer(indexBuffer)
      gl.deleteProgram(meshProg)
    }
  }, [pointerStateRef, scrollProgressRef, tone])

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
