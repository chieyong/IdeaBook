import { useTaal } from '../context/TaalContext'

/** Zegt in de demo waar je naar kijkt, met de weg naar inloggen ernaast. */
export default function DemoBalk({ onInloggen }) {
  const { t } = useTaal()

  return (
    <div className="demobalk" role="status">
      <span>
        <strong>{t('demo.kop')}</strong> {t('demo.uitleg')}
      </span>
      <button className="knop-kaal" type="button" onClick={onInloggen}>
        {t('demo.inloggen')}
      </button>
    </div>
  )
}
