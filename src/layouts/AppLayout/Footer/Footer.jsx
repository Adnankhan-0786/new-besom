import './Footer.css'

// Thin footer: the ESCOM logos image with one line of text under it.
// Put the image at public/images/all-escoms.webp. Until it exists, only the text shows.
export default function Footer() {
  return (
    <footer className="footer">
      <img src="/images/all-escoms.webp" alt="Logos of BESCOM, GESCOM, CESC, MESCOM and HESCOM" width="728" height="128" loading="lazy"
        onError={(e) => { e.currentTarget.hidden = true }} />
      <p>All ESCOMs of Karnataka · BESCOM · HESCOM · GESCOM · MESCOM · CESC</p>
    </footer>
  )
}
