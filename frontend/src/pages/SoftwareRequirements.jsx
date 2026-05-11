import InfoPage from '../components/InfoPage.jsx';
import { Link } from 'react-router-dom';

export default function SoftwareRequirements() {
  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/">
          ← Главная
        </Link>
      </div>
      <InfoPage
        eyebrow="Материалы конференции"
        title="Требуемое программное обеспечение"
        intro="Для работы с PDF-тезисами и этим сайтом рекомендуем современное окружение."
      >
        <div className="info-page-prose">
          <h2 className="info-page-h2">Чтение PDF</h2>
          <p>
            Для открытия файлов тезисов на компьютере установите программу просмотра PDF или используйте встроенный
            просмотр в браузере.
          </p>
          <ul className="info-page-ul">
            <li>
              <a href="https://get.adobe.com/reader/" target="_blank" rel="noopener noreferrer">
                Adobe Acrobat Reader
              </a>
            </li>
            <li>
              <a href="https://www.foxit.com/pdf-reader/" target="_blank" rel="noopener noreferrer">
                Foxit PDF Reader
              </a>
            </li>
            <li>Другие актуальные PDF-ридеры и просмотр во вкладке браузера.</li>
          </ul>

          <h2 className="info-page-h2">Веб-браузер</h2>
          <p>
            Для корректного отображения этого сайта и материалов конференции используйте актуальную версию одного из
            браузеров:
          </p>
          <ul className="info-page-ul">
            <li>
              <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer">
                Google Chrome
              </a>
            </li>
            <li>
              <a href="https://www.mozilla.org/firefox/" target="_blank" rel="noopener noreferrer">
                Mozilla Firefox
              </a>
            </li>
            <li>
              <a href="https://www.microsoft.com/edge" target="_blank" rel="noopener noreferrer">
                Microsoft Edge
              </a>
            </li>
            <li>
              <a href="https://www.apple.com/safari/" target="_blank" rel="noopener noreferrer">
                Safari
              </a>{' '}
              (macOS, iOS)
            </li>
          </ul>
        </div>
      </InfoPage>
    </div>
  );
}
