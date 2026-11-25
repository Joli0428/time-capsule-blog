import { Link, useNavigate } from 'react-router-dom'
import arrowLeft from '../assets/figma/arrow-left.svg'

type Crumb = { label: string; to?: string }

/** Figma: back arrow + "星群總覽 / 朋友圈" */
export default function Breadcrumb({ items, back }: { items: Crumb[]; back: string }) {
  const navigate = useNavigate()
  return (
    <div className="breadcrumb">
      <button className="icon-btn icon-btn--back" onClick={() => navigate(back)} aria-label="返回">
        <img src={arrowLeft} alt="" width={24} height={24} />
      </button>
      <span>
        {items.map((c, i) => (
          <span key={c.label + i}>
            {i > 0 && ' / '}
            {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
          </span>
        ))}
      </span>
    </div>
  )
}
