import { Children, useRef, type ReactNode } from 'react'
import arrowLeft from '../assets/figma/arrow-left.svg'
import arrowRight from '../assets/figma/arrow-right.svg'

/** Figma: Viewport / 橫向星球瀏覽 with Control / Back & Forward arrow. */
export default function Carousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <div className="carousel">
      <button className="icon-btn" onClick={() => scroll(-1)} aria-label="上一個">
        <img src={arrowLeft} alt="" width={24} height={24} />
      </button>
      <div className="carousel__track" ref={track}>
        {Children.map(children, (child) => <div className="carousel__item">{child}</div>)}
      </div>
      <button className="icon-btn" onClick={() => scroll(1)} aria-label="下一個">
        <img src={arrowRight} alt="" width={24} height={24} />
      </button>
    </div>
  )
}
