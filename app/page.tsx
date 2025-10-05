"use client"

import { useRef, useState, useEffect } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText as GSAPSplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"
import { motion, useInView } from "framer-motion"
import Image from "next/image"
import type { JSX } from "react/jsx-runtime"
import { Renderer, Program, Mesh, Triangle, Color } from "ogl"

gsap.registerPlugin(ScrollTrigger, GSAPSplitText, useGSAP)

// ============================================
// SPLIT TEXT COMPONENT (GSAP)
// Animates text character by character
// ============================================
const SplitText = ({
  text,
  className = "",
  delay = 100,
  duration = 0.6,
  ease = "power3.out",
  tag = "h1" as keyof JSX.IntrinsicElements,
}) => {
  const ref = useRef<HTMLElement>(null)
  const [fontsLoaded, setFontsLoaded] = useState(false)

  useEffect(() => {
    if (document.fonts.status === "loaded") {
      setFontsLoaded(true)
    } else {
      document.fonts.ready.then(() => setFontsLoaded(true))
    }
  }, [])

  useGSAP(
    () => {
      if (!ref.current || !text || !fontsLoaded) return
      const el = ref.current as any

      if (el._splitInstance) {
        try {
          el._splitInstance.revert()
        } catch (_) {}
        el._splitInstance = null
      }

      const splitInstance = new GSAPSplitText(el, {
        type: "chars",
        charsClass: "split-char",
      })

      gsap.fromTo(
        splitInstance.chars,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration,
          ease,
          stagger: delay / 1000,
        },
      )

      el._splitInstance = splitInstance

      return () => {
        try {
          splitInstance.revert()
        } catch (_) {}
      }
    },
    { dependencies: [text, fontsLoaded], scope: ref },
  )

  const Tag = tag
  return (
    <Tag ref={ref as any} className={className} style={{ textAlign: "center", overflow: "visible" }}>
      {text}
    </Tag>
  )
}

// ============================================
// ANIMATED LIST COMPONENT (MOTION)
// Scale and fade animation on scroll into view
// ============================================
const AnimatedItem = ({ children, delay = 0, index, onMouseEnter, onClick }: any) => {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.5 })

  return (
    <motion.div
      ref={ref}
      data-index={index}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      initial={{ scale: 0.7, opacity: 0 }}
      animate={inView ? { scale: 1, opacity: 1 } : { scale: 0.7, opacity: 0 }}
      transition={{ duration: 0.2, delay }}
      style={{ marginBottom: "1rem", cursor: "pointer" }}
    >
      {children}
    </motion.div>
  )
}

const AnimatedList = ({ items, onItemSelect, selectedIndex, setSelectedIndex }: any) => {
  const listRef = useRef(null)

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: "600px" }}>
      <div
        ref={listRef}
        style={{
          maxHeight: "400px",
          overflowY: "auto",
          padding: "16px",
          scrollbarWidth: "thin",
          scrollbarColor: "#3b82f6 rgba(0,0,0,0.3)",
        }}
      >
        {items.map((item: string, index: number) => (
          <AnimatedItem
            key={index}
            delay={0.1}
            index={index}
            onMouseEnter={() => setSelectedIndex(index)}
            onClick={() => {
              setSelectedIndex(index)
              if (onItemSelect) onItemSelect(item, index)
            }}
          >
            <div
              style={{
                padding: "20px",
                background:
                  selectedIndex === index
                    ? "linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(139, 92, 246, 0.3))"
                    : "rgba(17, 24, 39, 0.6)",
                borderRadius: "12px",
                border: selectedIndex === index ? "2px solid #3b82f6" : "2px solid transparent",
                backdropFilter: "blur(10px)",
                transition: "all 0.3s ease",
              }}
            >
              <p style={{ color: "white", margin: 0, fontSize: "18px", fontWeight: "500" }}>{item}</p>
            </div>
          </AnimatedItem>
        ))}
      </div>
    </div>
  )
}

// ============================================
// AURORA BACKGROUND COMPONENT (OGL)
// WebGL-based animated aurora effect with simplex noise
// ============================================
const Aurora = ({ colorStops = ["#3A29FF", "#FF94B4", "#FF3232"], amplitude = 1.0, blend = 0.5, speed = 0.5 }) => {
  const ctnDom = useRef(null)
  const propsRef = useRef({ colorStops, amplitude, blend, speed })

  useEffect(() => {
    propsRef.current = { colorStops, amplitude, blend, speed }
  }, [colorStops, amplitude, blend, speed])

  useEffect(() => {
    const ctn = ctnDom.current
    if (!ctn) return

    // Vertex shader - defines geometry positions
    const VERT = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`

    // Fragment shader - creates the aurora effect with simplex noise
    const FRAG = `#version 300 es
precision highp float;
uniform float uTime;
uniform float uAmplitude;
uniform vec3 uColorStops[3];
uniform vec2 uResolution;
uniform float uBlend;
out vec4 fragColor;

// Permutation function for noise generation
vec3 permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

// Simplex noise function for organic movement
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// Color gradient calculation with 3 color stops
struct ColorStop {
  vec3 color;
  float position;
};

#define COLOR_RAMP(colors, factor, finalColor) { int index = 0; for (int i = 0; i < 2; i++) { ColorStop currentColor = colors[i]; bool isInBetween = currentColor.position <= factor; index = int(mix(float(index), float(i), float(isInBetween))); } ColorStop currentColor = colors[index]; ColorStop nextColor = colors[index + 1]; float range = nextColor.position - currentColor.position; float lerpFactor = (factor - currentColor.position) / range; finalColor = mix(currentColor.color, nextColor.color, lerpFactor); }

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  
  // Setup color gradient stops
  ColorStop colors[3];
  colors[0] = ColorStop(uColorStops[0], 0.0);
  colors[1] = ColorStop(uColorStops[1], 0.5);
  colors[2] = ColorStop(uColorStops[2], 1.0);
  
  vec3 rampColor;
  COLOR_RAMP(colors, uv.x, rampColor);
  
  // Generate aurora wave effect
  float height = snoise(vec2(uv.x * 2.0 + uTime * 0.1, uTime * 0.25)) * 0.5 * uAmplitude;
  height = exp(height);
  height = (uv.y * 2.0 - height + 0.2);
  float intensity = 0.6 * height;
  
  // Apply smooth fade for aurora appearance
  float midPoint = 0.20;
  float auroraAlpha = smoothstep(midPoint - uBlend * 0.5, midPoint + uBlend * 0.5, intensity);
  
  vec3 auroraColor = intensity * rampColor;
  fragColor = vec4(auroraColor * auroraAlpha, auroraAlpha);
}`

    // Initialize WebGL renderer
    const renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: true })
    const gl = renderer.gl
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // Handle canvas resize
    const resize = () => {
      if (!ctn) return
      renderer.setSize(ctn.offsetWidth, ctn.offsetHeight)
      if (program) program.uniforms.uResolution.value = [ctn.offsetWidth, ctn.offsetHeight]
    }

    window.addEventListener("resize", resize)

    // Create fullscreen triangle geometry
    const geometry = new Triangle(gl)
    if (geometry.attributes.uv) delete geometry.attributes.uv

    // Convert hex colors to RGB arrays
    const colorStopsArray = colorStops.map((hex) => {
      const c = new Color(hex)
      return [c.r, c.g, c.b]
    })

    // Create shader program with uniforms
    const program = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: amplitude },
        uColorStops: { value: colorStopsArray },
        uResolution: { value: [ctn.offsetWidth, ctn.offsetHeight] },
        uBlend: { value: blend },
      },
    })

    const mesh = new Mesh(gl, { geometry, program })
    ctn.appendChild(gl.canvas)

    // Animation loop
    let animateId = 0
    const update = (t) => {
      animateId = requestAnimationFrame(update)
      const { speed: currentSpeed } = propsRef.current
      program.uniforms.uTime.value = t * 0.001 * (currentSpeed || 0.5)
      renderer.render({ scene: mesh })
    }

    animateId = requestAnimationFrame(update)
    resize()

    // Cleanup
    return () => {
      cancelAnimationFrame(animateId)
      window.removeEventListener("resize", resize)
      if (ctn && gl.canvas.parentNode === ctn) ctn.removeChild(gl.canvas)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }, [colorStops, amplitude, blend, speed])

  return <div ref={ctnDom} style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0 }} />
}

// ============================================
// MAIN PORTFOLIO COMPONENT
// Combines all three components
// ============================================
export default function FirekidPortfolio() {
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [githubStats, setGithubStats] = useState<any>(null)
  const [githubRepos, setGithubRepos] = useState<any[]>([])
  const [githubLanguages, setGithubLanguages] = useState<any>(null)
  const [showComingSoon, setShowComingSoon] = useState(false)

  useEffect(() => {
    const fetchGithubData = async () => {
      try {
        // Fetch user stats
        const userResponse = await fetch("https://api.github.com/users/Firekid-is-him")
        const userData = await userResponse.json()
        setGithubStats(userData)

        // Fetch repositories
        const reposResponse = await fetch("https://api.github.com/users/Firekid-is-him/repos?sort=updated&per_page=100")
        const reposData = await reposResponse.json()
        setGithubRepos(reposData)

        // Calculate total stars and forks
        const totalStars = reposData.reduce((acc: number, repo: any) => acc + repo.stargazers_count, 0)
        const totalForks = reposData.reduce((acc: number, repo: any) => acc + repo.forks_count, 0)

        // Get language statistics
        const languageCount: any = {}
        for (const repo of reposData) {
          if (repo.language) {
            languageCount[repo.language] = (languageCount[repo.language] || 0) + 1
          }
        }

        setGithubLanguages({
          totalStars,
          totalForks,
          languages: Object.entries(languageCount)
            .sort((a: any, b: any) => b[1] - a[1])
            .slice(0, 5),
        })
      } catch (error) {
        console.error("Failed to fetch GitHub data:", error)
      }
    }
    fetchGithubData()
  }, [])

  const services = [
    "🌐 Full-Stack Web Development",
    "💬 Telegram Bot Development",
    "🎮 Discord Bot Development",
    "📱 WhatsApp Bot Integration",
    "🐍 Python Scripts & Automation",
    "⚡ Backend API Development",
  ]

  // Get top repositories
  const topRepos = githubRepos.sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 3)

  return (
    <div
      style={{
        width: "100vw",
        minHeight: "100vh",
        overflow: "auto",
        position: "relative",
        background: "#0a0a0a",
      }}
    >
      {/* Aurora Background Layer */}
      <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", zIndex: 0 }}>
        <Aurora />
      </div>

      {/* Content Layer */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: "2rem 1rem",
          gap: "4rem",
          paddingTop: "4rem",
          paddingBottom: "6rem",
        }}
      >
        {/* Profile Picture */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8, ease: "backOut" }}
          style={{
            position: "relative",
            width: "clamp(120px, 20vw, 160px)",
            height: "clamp(120px, 20vw, 160px)",
            borderRadius: "50%",
            overflow: "hidden",
            border: "4px solid rgba(59, 130, 246, 0.5)",
            boxShadow: "0 0 40px rgba(59, 130, 246, 0.4), 0 0 80px rgba(239, 68, 68, 0.2)",
          }}
        >
          <Image
            src="/images/design-mode/photo-2025-10-05-17-47-25(1).jpg"
            alt="Firekid Profile"
            fill
            style={{ objectFit: "cover" }}
            priority
          />
        </motion.div>

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, x: -100 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 1.2, ease: "easeOut" }}
          style={{ textAlign: "center", maxWidth: "900px", width: "100%" }}
        >
          <h1
            className="hero-text-orbitron"
            style={{
              fontSize: "clamp(2rem, 8vw, 4.5rem)",
              fontWeight: 900,
              color: "white",
              textShadow: "0 0 30px rgba(59, 130, 246, 0.6), 0 0 60px rgba(239, 68, 68, 0.4)",
              letterSpacing: "0.05em",
              lineHeight: 1.2,
              fontFamily: "var(--font-orbitron)",
              textTransform: "uppercase",
            }}
          >
            Hey, I&apos;m Firekid,
            <br />
            Welcome to my world
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5, duration: 0.8 }}
            style={{
              color: "rgba(255, 255, 255, 0.85)",
              fontSize: "clamp(1rem, 3vw, 1.25rem)",
              marginTop: "1.5rem",
              fontWeight: "400",
              maxWidth: "700px",
              lineHeight: "1.6",
              margin: "1.5rem auto 0",
              textAlign: "center",
            }}
          >
            I work on webs, full web creation and social bot, a Backend wizard, a gamer and full-stack problem solver.
          </motion.p>
        </motion.div>

        {githubStats && githubLanguages && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.8, duration: 0.8 }}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "1rem",
              maxWidth: "900px",
              width: "100%",
              padding: "0 1rem",
            }}
          >
            <div
              style={{
                padding: "1.5rem 1rem",
                background: "rgba(59, 130, 246, 0.1)",
                borderRadius: "12px",
                border: "1px solid rgba(59, 130, 246, 0.3)",
                textAlign: "center",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: "bold", color: "#3b82f6" }}>
                {githubStats.public_repos}
              </div>
              <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.7)", marginTop: "0.25rem" }}>
                Public Repos
              </div>
            </div>
            <div
              style={{
                padding: "1.5rem 1rem",
                background: "rgba(251, 191, 36, 0.1)",
                borderRadius: "12px",
                border: "1px solid rgba(251, 191, 36, 0.3)",
                textAlign: "center",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: "bold", color: "#fbbf24" }}>
                {githubLanguages.totalStars}
              </div>
              <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.7)", marginTop: "0.25rem" }}>
                Total Stars
              </div>
            </div>
            <div
              style={{
                padding: "1.5rem 1rem",
                background: "rgba(139, 92, 246, 0.1)",
                borderRadius: "12px",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                textAlign: "center",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: "bold", color: "#8b5cf6" }}>
                {githubLanguages.totalForks}
              </div>
              <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.7)", marginTop: "0.25rem" }}>
                Total Forks
              </div>
            </div>
            <div
              style={{
                padding: "1.5rem 1rem",
                background: "rgba(239, 68, 68, 0.1)",
                borderRadius: "12px",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                textAlign: "center",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: "bold", color: "#ef4444" }}>
                {githubStats.followers}
              </div>
              <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.7)", marginTop: "0.25rem" }}>
                Followers
              </div>
            </div>
            <div
              style={{
                padding: "1.5rem 1rem",
                background: "rgba(16, 185, 129, 0.1)",
                borderRadius: "12px",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                textAlign: "center",
                backdropFilter: "blur(10px)",
              }}
            >
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: "bold", color: "#10b981" }}>
                {githubStats.following}
              </div>
              <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.7)", marginTop: "0.25rem" }}>
                Following
              </div>
            </div>
          </motion.div>
        )}

        {githubLanguages && githubLanguages.languages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2, duration: 0.8 }}
            style={{
              width: "100%",
              maxWidth: "900px",
              padding: "0 1rem",
            }}
          >
            <h2
              style={{
                fontSize: "clamp(1.5rem, 4vw, 2rem)",
                fontWeight: "bold",
                color: "white",
                textAlign: "center",
                marginBottom: "1.5rem",
                fontFamily: "var(--font-orbitron)",
              }}
            >
              Most Used Languages
            </h2>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "1rem",
                justifyContent: "center",
              }}
            >
              {githubLanguages.languages.map(([lang, count]: [string, number], idx: number) => {
                const colors = ["#3b82f6", "#ef4444", "#10b981", "#fbbf24", "#8b5cf6"]
                return (
                  <div
                    key={lang}
                    style={{
                      padding: "0.75rem 1.5rem",
                      background: `rgba(${idx === 0 ? "59, 130, 246" : idx === 1 ? "239, 68, 68" : idx === 2 ? "16, 185, 129" : idx === 3 ? "251, 191, 36" : "139, 92, 246"}, 0.15)`,
                      borderRadius: "24px",
                      border: `1px solid ${colors[idx % colors.length]}40`,
                      backdropFilter: "blur(10px)",
                    }}
                  >
                    <span style={{ color: colors[idx % colors.length], fontWeight: "600", fontSize: "1rem" }}>
                      {lang}
                    </span>
                    <span style={{ color: "rgba(255, 255, 255, 0.6)", marginLeft: "0.5rem", fontSize: "0.875rem" }}>
                      ({count} repos)
                    </span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* Services List */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.2, duration: 0.8 }}
          style={{ width: "100%", display: "flex", justifyContent: "center", padding: "0 1rem" }}
        >
          <AnimatedList
            items={services}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            onItemSelect={(item: string) => console.log("Selected:", item)}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.5, duration: 0.8 }}
          style={{
            width: "100%",
            maxWidth: "900px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
            gap: "1.5rem",
            padding: "0 1rem",
          }}
        >
          <a
            href="https://github.com/Firekid-is-him"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              position: "relative",
              height: "200px",
              borderRadius: "16px",
              overflow: "hidden",
              border: "2px solid rgba(59, 130, 246, 0.3)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
              transition: "transform 0.3s ease, box-shadow 0.3s ease",
              cursor: "pointer",
              textDecoration: "none",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px)"
              e.currentTarget.style.boxShadow = "0 12px 48px rgba(59, 130, 246, 0.4)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)"
              e.currentTarget.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.4)"
            }}
          >
            <Image
              src="/images/design-mode/photo-2025-10-05-18-18-49(1).jpg"
              alt="GitHub Projects"
              fill
              style={{ objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                padding: "1rem",
                background: "linear-gradient(to top, rgba(0,0,0,0.9), transparent)",
                color: "white",
                fontWeight: "600",
                fontSize: "clamp(0.875rem, 2.5vw, 1rem)",
              }}
            >
              I will post files on my github
            </div>
          </a>

          <div
            onClick={() => setShowComingSoon(true)}
            style={{
              position: "relative",
              height: "200px",
              borderRadius: "16px",
              overflow: "hidden",
              border: "2px solid rgba(239, 68, 68, 0.3)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
              transition: "transform 0.3s ease, box-shadow 0.3s ease",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px)"
              e.currentTarget.style.boxShadow = "0 12px 48px rgba(239, 68, 68, 0.4)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)"
              e.currentTarget.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.4)"
            }}
          >
            <Image
              src="/images/design-mode/photo-2025-10-05-18-18-57(1).jpg"
              alt="Builds"
              fill
              style={{ objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                padding: "1rem",
                background: "linear-gradient(to top, rgba(0,0,0,0.9), transparent)",
                color: "white",
                fontWeight: "600",
                fontSize: "clamp(0.875rem, 2.5vw, 1rem)",
              }}
            >
              Builds
            </div>
          </div>
        </motion.div>

        {topRepos.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.7, duration: 0.8 }}
            style={{
              width: "100%",
              maxWidth: "900px",
              padding: "0 1rem",
            }}
          >
            <h2
              style={{
                fontSize: "clamp(1.5rem, 4vw, 2rem)",
                fontWeight: "bold",
                color: "white",
                textAlign: "center",
                marginBottom: "1.5rem",
                fontFamily: "var(--font-orbitron)",
              }}
            >
              Top Repositories
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
                gap: "1rem",
              }}
            >
              {topRepos.map((repo: any) => (
                <a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "1.5rem",
                    background: "rgba(17, 24, 39, 0.6)",
                    borderRadius: "12px",
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                    backdropFilter: "blur(10px)",
                    textDecoration: "none",
                    transition: "all 0.3s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(59, 130, 246, 0.15)"
                    e.currentTarget.style.transform = "translateY(-4px)"
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(17, 24, 39, 0.6)"
                    e.currentTarget.style.transform = "translateY(0)"
                  }}
                >
                  <h3
                    style={{
                      color: "#3b82f6",
                      fontSize: "1.125rem",
                      fontWeight: "600",
                      marginBottom: "0.5rem",
                    }}
                  >
                    {repo.name}
                  </h3>
                  <p
                    style={{
                      color: "rgba(255, 255, 255, 0.7)",
                      fontSize: "0.875rem",
                      marginBottom: "1rem",
                      lineHeight: "1.5",
                    }}
                  >
                    {repo.description || "No description available"}
                  </p>
                  <div style={{ display: "flex", gap: "1rem", fontSize: "0.875rem" }}>
                    <span style={{ color: "#fbbf24" }}>⭐ {repo.stargazers_count}</span>
                    <span style={{ color: "#8b5cf6" }}>🔱 {repo.forks_count}</span>
                    {repo.language && <span style={{ color: "#10b981" }}>● {repo.language}</span>}
                  </div>
                </a>
              ))}
            </div>
          </motion.div>
        )}

        {/* Coming Soon Modal */}
        {showComingSoon && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setShowComingSoon(false)}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0, 0, 0, 0.8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              backdropFilter: "blur(10px)",
              padding: "1rem",
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              style={{
                background: "linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(59, 130, 246, 0.2))",
                padding: "clamp(2rem, 5vw, 3rem)",
                borderRadius: "24px",
                border: "2px solid rgba(255, 255, 255, 0.2)",
                textAlign: "center",
                maxWidth: "400px",
                width: "100%",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  fontSize: "clamp(3rem, 10vw, 4rem)",
                  marginBottom: "1rem",
                }}
              >
                🚧
              </div>
              <h2
                style={{
                  fontSize: "clamp(1.5rem, 5vw, 2.5rem)",
                  fontWeight: "bold",
                  color: "white",
                  marginBottom: "1rem",
                  fontFamily: "var(--font-orbitron)",
                }}
              >
                COMING SOON
              </h2>
              <p style={{ color: "rgba(255, 255, 255, 0.7)", fontSize: "clamp(0.875rem, 3vw, 1.125rem)" }}>
                This section is under construction. Stay tuned for amazing builds!
              </p>
              <button
                onClick={() => setShowComingSoon(false)}
                style={{
                  marginTop: "2rem",
                  padding: "12px 32px",
                  background: "rgba(255, 255, 255, 0.1)",
                  color: "white",
                  border: "2px solid rgba(255, 255, 255, 0.3)",
                  borderRadius: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  fontSize: "1rem",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)"
                }}
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.9, duration: 0.8 }}
          style={{
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
            justifyContent: "center",
            padding: "0 1rem",
          }}
        >
          <a
            href="https://t.me/unikruzng"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "14px 32px",
              background: "linear-gradient(135deg, #2563eb, #3b82f6)",
              color: "white",
              textDecoration: "none",
              borderRadius: "12px",
              fontWeight: "600",
              fontSize: "clamp(0.875rem, 2.5vw, 1rem)",
              boxShadow: "0 4px 20px rgba(37, 99, 235, 0.4)",
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              border: "none",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)"
              e.currentTarget.style.boxShadow = "0 6px 25px rgba(37, 99, 235, 0.6)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)"
              e.currentTarget.style.boxShadow = "0 4px 20px rgba(37, 99, 235, 0.4)"
            }}
          >
            Let&apos;s Talk
          </a>

          <a
            href="https://github.com/Firekid-is-him"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "14px 32px",
              background: "rgba(255, 255, 255, 0.1)",
              color: "white",
              textDecoration: "none",
              borderRadius: "12px",
              fontWeight: "600",
              fontSize: "clamp(0.875rem, 2.5vw, 1rem)",
              border: "2px solid rgba(255, 255, 255, 0.2)",
              backdropFilter: "blur(10px)",
              transition: "all 0.2s ease",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"
              e.currentTarget.style.transform = "translateY(-2px)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)"
              e.currentTarget.style.transform = "translateY(0)"
            }}
          >
            Check My GitHub
          </a>

          <a
            href="https://x.com/firekid_is_him?t=yIqT_LNDCYNWfdk1dCGq0Q&s=09"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "14px 32px",
              background: "rgba(255, 255, 255, 0.1)",
              color: "white",
              textDecoration: "none",
              borderRadius: "12px",
              fontWeight: "600",
              fontSize: "clamp(0.875rem, 2.5vw, 1rem)",
              border: "2px solid rgba(255, 255, 255, 0.2)",
              backdropFilter: "blur(10px)",
              transition: "all 0.2s ease",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"
              e.currentTarget.style.transform = "translateY(-2px)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)"
              e.currentTarget.style.transform = "translateY(0)"
            }}
          >
            Follow on X
          </a>
        </motion.div>

        {/* Footer Note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3.1, duration: 1 }}
          style={{
            color: "rgba(255, 255, 255, 0.5)",
            fontSize: "clamp(0.75rem, 2vw, 0.875rem)",
            marginTop: "2rem",
            textAlign: "center",
            padding: "0 1rem",
          }}
        >
          Available for freelance projects • Quick turnaround • Quality guaranteed
        </motion.p>
      </div>

      {/* Global Styles */}
      <style jsx global>{`
        .hero-text-orbitron {
          font-family: var(--font-orbitron), sans-serif;
        }
        
        * {
          box-sizing: border-box;
        }
        
        body {
          margin: 0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
        }

        ::-webkit-scrollbar {
          width: 8px;
        }

        ::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
        }

        ::-webkit-scrollbar-thumb {
          background: rgba(59, 130, 246, 0.5);
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.7);
        }
      `}</style>
    </div>
  )
}
