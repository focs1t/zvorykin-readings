import { WORK_STATUS_CATALOG_HINTS } from '../data/workStatusLabels.js';

export default function WorkStatusLegend() {
  return (
    <div className="readings-status-legend" aria-labelledby="readings-status-legend-title">
      <p id="readings-status-legend-title" className="readings-status-legend-title">
        Статусы после отправки работы
      </p>
      <ul className="readings-status-legend-list">
        {WORK_STATUS_CATALOG_HINTS.map((row) => (
          <li key={row.code}>
            <strong>{row.label}</strong> — {row.hint}
          </li>
        ))}
      </ul>
    </div>
  );
}
