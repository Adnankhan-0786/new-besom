import { useEffect, useRef, useState } from 'react'
import { ESCOMS } from '@/config/escoms.js'
import { MAP_COLORS } from '@/config/mapColors.js'
import './KarnatakaMap.css'

// controls: a ref that receives { pulse, dive } once the map is running.
export default function KarnatakaMap({ controls, onHot }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const tags = useRef([])
  const map = useRef(null)
  const [moved, setMoved] = useState(false)

  useEffect(() => {
    let gone = false
    // Loaded after the form works, so a slow network never delays sign in.
    import('./renderer.js')
      .then(({ createMap }) => {
        if (gone) return
        map.current = createMap({ el: box.current, canvas: canvas.current, tags: tags.current, colors: MAP_COLORS, onMoved: setMoved, onHot })
        if (controls) controls.current = map.current
      })
      .catch(() => {}) // the page works without the map
    return () => {
      gone = true
      map.current?.destroy()
      map.current = null
      if (controls) controls.current = null
    }
  }, [])

  return (
    <div className="map" ref={box}>
      <canvas ref={canvas} aria-hidden="true" />
      {ESCOMS.map((e, i) => (
        <div key={e.name} className="tag" style={{ '--tint': e.tint }} ref={(node) => { tags.current[i] = node }}>
          <i className="dot" /><i className="pole" />
          <button type="button" tabIndex={-1} className="plate" onClick={() => map.current?.pick(i)}>
            <b>{e.name}</b><small>{e.city}</small>
          </button>
        </div>
      ))}
      <div className="tips">
        <span className="mouse">Drag to rotate, scroll to zoom</span><span className="touch">Drag to rotate, pinch to zoom</span>
        {moved && <button type="button" onClick={() => map.current?.reset()}>Reset view</button>}
      </div>
    </div>
  )
}
