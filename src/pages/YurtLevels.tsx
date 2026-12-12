import { useNavigate } from 'react-router'
import { useScreenVoice } from '../audio/useScreenVoice'
import { TileGrid } from '../components/TileGrid'
import { TopBar } from '../components/TopBar'
import { phrases } from '../data/content'
import { INSIDE_VIEWBOX, ITEMS, MOVABLE, Room } from '../games/yurt/inside'
import { DRAW_ORDER, PARTS } from '../games/yurt/parts'

/** Выбор уровня юрты: две картинки — юрта снаружи и юрта внутри. */
export default function YurtLevels() {
  const nav = useNavigate()
  const replay = useScreenVoice(phrases.yurtLevels)
  return (
    <div className="screen">
      <TopBar back="/" onMascot={replay} />
      <TileGrid
        max={420}
        tiles={[
          {
            key: '1',
            label: 'yurt level 1',
            color: '#BFE0FA',
            content: (
              <svg viewBox="40 30 320 290" className="w-full h-full" aria-hidden>
                <ellipse cx="200" cy="298" rx="156" ry="16" fill="#9FD67F" />
                {DRAW_ORDER.map((id) => {
                  const { Shape } = PARTS[id]
                  return <Shape key={id} />
                })}
              </svg>
            ),
            onClick: () => nav('/yurt/1'),
          },
          {
            key: '2',
            label: 'yurt level 2',
            color: '#FFE2B0',
            content: (
              <svg viewBox={INSIDE_VIEWBOX} className="w-full h-auto" aria-hidden>
                <Room />
                <ITEMS.tor.Shape />
                {MOVABLE.map((id) => {
                  const { Shape } = ITEMS[id]
                  return <Shape key={id} />
                })}
              </svg>
            ),
            onClick: () => nav('/yurt/2'),
          },
        ]}
      />
    </div>
  )
}
