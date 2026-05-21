import styles from '../styles/App.module.css';

export default function CityMap({ districts, selectedDistrict, onSelect }) {
  return (
    <div className={styles.cityMap}>
      {districts.map(district => {
        const status = district.is_mine ? 'mine' : district.owner_id ? 'owned' : 'free';
        return (
          <button
            key={district.id}
            className={`${styles.mapCell} ${styles[status]} ${selectedDistrict?.id === district.id ? styles.selected : ''}`}
            style={{ gridColumn: district.x + 1, gridRow: district.y + 1 }}
            onClick={() => onSelect(district.id)}
          >
            <strong>{district.name}</strong>
            <span>{district.base_price.toLocaleString('ru-RU')}</span>
          </button>
        );
      })}
    </div>
  );
}
