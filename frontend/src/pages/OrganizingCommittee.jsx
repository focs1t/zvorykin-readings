import InfoPage from '../components/InfoPage.jsx';

export default function OrganizingCommittee() {
  return (
    <InfoPage
      eyebrow="XVII конференция"
      title="Организационный комитет"
      intro="Состав по материалам Муромского института ВлГУ."
    >
      <div className="info-page-prose">
        <h2 className="info-page-h2">Председатель</h2>
        <p>
          <strong>Жизняков А.Л.</strong> — д.т.н., профессор, директор МИ ВлГУ, Муром.
        </p>

        <h2 className="info-page-h2">Члены организационного комитета</h2>
        <ul className="info-page-ul">
          <li>
            <strong>Андрианов Д.Е.</strong> — д-р техн. наук, заместитель директора по УР МИ ВлГУ.
          </li>
          <li>
            <strong>Булкин В.В.</strong> — д-р техн. наук, профессор МИ ВлГУ.
          </li>
          <li>
            <strong>Карпов А.В.</strong> — канд. техн. наук, доцент, декан МСФ МИ ВлГУ.
          </li>
          <li>
            <strong>Орлов А.А.</strong> — д-р техн. наук, заместитель директора по РЭО и ДОТ МИ ВлГУ.
          </li>
          <li>
            <strong>Попова Т.Н.</strong> — канд. соц. наук, декан ГФ МИ ВлГУ.
          </li>
          <li>
            <strong>Рыжкова М.Н.</strong> — канд. техн. наук, доцент, декан ФИТР МИ ВлГУ.
          </li>
          <li>
            <strong>Платонова А.С.</strong> — канд. техн. наук, начальник научно-исследовательского сектора МИ
            ВлГУ, выпускающий редактор сборника тезисов докладов.
          </li>
          <li>
            <strong>Скворцов К.В.</strong> — заместитель директора по административно-хозяйственной работе МИ
            ВлГУ.
          </li>
        </ul>
      </div>
    </InfoPage>
  );
}
