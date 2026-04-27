import InfoPage from '../components/InfoPage.jsx';
import { CONFERENCE_SECTIONS } from '../data/conferenceSections.js';

export default function Sections() {
  return (
    <InfoPage
      eyebrow="Структура конференции"
      title="Секции"
      intro="Тематические секции конференции. Тот же перечень используется в каталоге чтений при выборе секции."
    >
      <ol className="info-page-ol info-page-ol-plain">
        {CONFERENCE_SECTIONS.map((s) => (
          <li key={s.code}>{s.title}</li>
        ))}
      </ol>
    </InfoPage>
  );
}
