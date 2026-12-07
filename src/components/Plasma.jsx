import { useEffect, useRef } from "react";
import { Renderer, Program, Mesh, Triangle } from "ogl";
import './Plasma.css'; // ¡CRÍTICO! Asegúrate de que esta línea esté presente

// Función auxiliar para convertir color hexadecimal a RGB normalizado (0-1)
const hexToRgb = (hex) => {
  if (!hex || hex.length !== 7 || hex[0] !== '#') {
    console.warn("Plasma: Color hexadecimal inválido, usando blanco por defecto.");
    return [1, 1, 1]; // Blanco por defecto si el formato es inválido
  }
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
};

// Shader de vértices
const vertex = `#version 300 es
precision highp float;
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

// Shader de fragmentos
const fragment = `#version 300 es
precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform vec3 uCustomColor;
uniform float uUseCustomColor;
uniform float uSpeed;
uniform float uDirection;
uniform float uScale;
uniform float uOpacity;
uniform vec2 uMouse;
uniform float uMouseInteractive;
out vec4 fragColor;

void mainImage(out vec4 o, vec2 C) {
  vec2 center = iResolution.xy * 0.5;
  C = (C - center) / uScale + center;
  
  vec2 mouseOffset = (uMouse - center) * 0.0002;
  C += mouseOffset * length(C - center) * step(0.5, uMouseInteractive);
  
  float i, d, z, T = iTime * uSpeed * uDirection;
  vec3 O, p, S;

  for (vec2 r = iResolution.xy, Q; ++i < 60.; O += o.w/d*o.xyz) {
    p = z*normalize(vec3(C-.5*r,r.y)); 
    p.z -= 4.; 
    S = p;
    d = p.y-T;
    
    p.x += .4*(1.+p.y)*sin(d + p.x*0.1)*cos(.34*d + p.x*0.05); 
    Q = p.xz *= mat2(cos(p.y+vec4(0,11,33,0)-T)); 
    z+= d = abs(sqrt(length(Q*Q)) - .25*(5.+S.y))/3.+8e-4; 
    o = 1.+sin(S.y+p.z*.5+S.z-length(S-p)+vec4(2,1,0,8));
  }
  
  o.xyz = tanh(O/1e4);
}

// Funciones para sanitizar valores (evitar NaN/Infinity)
bool finite1(float x){ return !(isnan(x) || isinf(x)); }
vec3 sanitize(vec3 c){
  return vec3(
    finite1(c.r) ? c.r : 0.0,
    finite1(c.g) ? c.g : 0.0,
    finite1(c.b) ? c.b : 0.0
  );
}

void main() {
  vec4 o = vec4(0.0);
  mainImage(o, gl_FragCoord.xy);
  vec3 rgb = sanitize(o.rgb);
  
  float intensity = (rgb.r + rgb.g + rgb.b) / 3.0;
  vec3 customColor = intensity * uCustomColor;
  vec3 finalColor = mix(rgb, customColor, step(0.5, uUseCustomColor));
  
  float alpha = length(rgb) * uOpacity;
  fragColor = vec4(finalColor, alpha);
}
`;

export default function Plasma({ // Cambiado a export default
  color = "#ffffff",
  speed = 1,
  direction = "forward",
  scale = 1,
  opacity = 1,
  mouseInteractive = true,
}) {
  console.log("Plasma component: Attempting to render."); // Depuración 1
  const containerRef = useRef(null);
  const mousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    console.log("Plasma useEffect: Starting initialization."); // Depuración 2

    if (!containerRef.current) {
      console.error("Plasma useEffect: containerRef is null. Cannot initialize WebGL.");
      return;
    }

    const useCustomColor = color ? 1.0 : 0.0;
    const customColorRgb = hexToRgb(color);
    const directionMultiplier = direction === "reverse" ? -1.0 : 1.0;

    let renderer, gl, canvas, program, mesh;
    let raf = 0; // requestAnimationFrame ID
    let ro; // ResizeObserver instance

    try {
      console.log("Plasma useEffect: Initializing WebGL renderer."); // Depuración 3
      renderer = new Renderer({
        webgl: 2, // Forzar WebGL 2.0
        alpha: true,
        antialias: false, // Desactivar antialias para algunos efectos
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      });
      gl = renderer.gl;
      canvas = gl.canvas;
      canvas.style.display = "block";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.position = "absolute"; // Asegura que el canvas se posicione dentro del padre
      canvas.style.top = "0";
      canvas.style.left = "0";
      containerRef.current.appendChild(canvas);
      console.log("Plasma useEffect: WebGL renderer initialized and canvas appended."); // Depuración 4
    } catch (e) {
      console.error("Plasma useEffect: Failed to initialize WebGL renderer or append canvas:", e);
      // Fallback para navegadores sin WebGL 2.0 o con errores
      if (containerRef.current) {
        containerRef.current.innerHTML = '<div style="background-color: #333; color: white; padding: 20px; text-align: center; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">Tu navegador no soporta WebGL o falló al iniciarlo.</div>';
      }
      return;
    }

    try {
      console.log("Plasma useEffect: Compiling shaders."); // Depuración 5
      const geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: vertex,
        fragment: fragment,
        uniforms: {
          iTime: { value: 0 },
          iResolution: { value: new Float32Array([1, 1]) },
          uCustomColor: { value: new Float32Array(customColorRgb) },
          uUseCustomColor: { value: useCustomColor },
          uSpeed: { value: speed * 0.4 }, // Ajuste de velocidad para este shader
          uDirection: { value: directionMultiplier },
          uScale: { value: scale },
          uOpacity: { value: opacity },
          uMouse: { value: new Float32Array([0, 0]) },
          uMouseInteractive: { value: mouseInteractive ? 1.0 : 0.0 },
        },
      });
      mesh = new Mesh(gl, { geometry, program });
      console.log("Plasma useEffect: Shaders compiled and mesh created."); // Depuración 6
    } catch (e) {
      console.error("Plasma useEffect: Failed to compile shaders or create program:", e);
      if (containerRef.current) {
        containerRef.current.innerHTML = '<div style="background-color: #550000; color: white; padding: 20px; text-align: center; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">Error al compilar el shader de plasma.</div>';
      }
      return;
    }

    const handleMouseMove = (e) => {
      if (!mouseInteractive || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mousePos.current.x = e.clientX - rect.left;
      mousePos.current.y = e.clientY - rect.top;
      const mouseUniform = program.uniforms.uMouse.value;
      mouseUniform[0] = mousePos.current.x;
      mouseUniform[1] = mousePos.current.y;
    };

    if (mouseInteractive) {
      containerRef.current.addEventListener("mousemove", handleMouseMove);
    }

    const setSize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      renderer.setSize(width, height);
      const res = program.uniforms.iResolution.value;
      res[0] = gl.drawingBufferWidth;
      res[1] = gl.drawingBufferHeight;
      console.log(`Plasma useEffect: Canvas resized to ${width}x${height}.`); // Depuración 7
    };

    ro = new ResizeObserver(setSize);
    ro.observe(containerRef.current);
    setSize(); // Llamar una vez para establecer el tamaño inicial

    const t0 = performance.now();
    const loop = (t) => {
      let timeValue = (t - t0) * 0.001;

      if (direction === "pingpong") {
        const cycle = Math.sin(timeValue * 0.5) * directionMultiplier;
        program.uniforms.uDirection.value = cycle;
      }

      program.uniforms.iTime.value = timeValue;
      renderer.render({ scene: mesh });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    console.log("Plasma useEffect: Animation loop started."); // Depuración 8

    return () => {
      console.log("Plasma useEffect: Cleanup running."); // Depuración 9
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (mouseInteractive && containerRef.current) {
        containerRef.current.removeEventListener("mousemove", handleMouseMove);
      }
      try {
        if (containerRef.current && canvas) {
            containerRef.current.removeChild(canvas);
        }
      } catch (e) {
        console.warn("Plasma useEffect: Canvas already removed or error during cleanup:", e);
      }
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      console.log("Plasma useEffect: Cleanup complete."); // Depuración 10
    };
  }, [color, speed, direction, scale, opacity, mouseInteractive]);

  return <div ref={containerRef} className="w-full h-full overflow-hidden relative plasma-container" />;
}
