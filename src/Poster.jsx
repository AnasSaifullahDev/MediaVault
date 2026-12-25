import { useState } from 'react'

// Keep a consistent cover shape even when a URL is missing or fails to load.
export default function Poster({ url, title = '', type = '', className = '', alt = '' }) {
  const [failed, setFailed] = useState(false)
  if (url && !failed) {
    return <img className={`mv-poster ${className}`} src={url} alt={alt}
      loading="lazy" onError={() => setFailed(true)} />
  }
  return <span className={`mv-poster mv-poster-fallback ${className}`} aria-hidden="true">
    <span className="mv-poster-initial">{title.trim().charAt(0).toUpperCase() || 'M'}</span>
    {type && <span className="mv-poster-type">{type}</span>}
  </span>
}
