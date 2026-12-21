import './home-locations.css';

export function HomeLocations({address, english}: {address:string; english:boolean}) {
  const t = (vi:string, en:string) => english ? en : vi;
  const locations = [
    {
      key:'office',
      title:t('Văn phòng','Office'),
      address,
      directions:`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
      label:t('Chỉ đường đến văn phòng','Directions to the office'),
    },
    {
      key:'workshop',
      title:t('Nhà xưởng','Workshop'),
      address:'C3 Lê Thị Riêng, phường Thới An, TP. Hồ Chí Minh',
      directions:'https://maps.app.goo.gl/L9Q2LeQcuuWD7eBt6',
      label:t('Chỉ đường đến nhà xưởng','Directions to the workshop'),
    },
  ];

  return <section className="section cc-locations" aria-labelledby="cc-locations-title">
    <div className="wrap">
      <h2 id="cc-locations-title">{t('Địa chỉ Color Center','Color Center locations')}</h2>
      <div className="cc-locations-grid">
        <div className="cc-location-cards">
          {locations.map(location => <article className="cc-location-card" key={location.key}>
            <div className="cc-location-card-title">
              <span className="cc-location-pin" aria-hidden="true"/>
              <h3>{location.title}</h3>
            </div>
            <p>{location.address}</p>
            <a href={location.directions} target="_blank" rel="noopener noreferrer">
              {location.label}<span aria-hidden="true">↗</span>
            </a>
          </article>)}
        </div>
        <figure className="cc-location-map">
          <iframe title={t('Bản đồ nhà xưởng Color Center','Color Center workshop map')}
            src="https://maps.google.com/maps?q=10.8644586%2C106.656293&z=17&output=embed"
            loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
          <figcaption>{t('Bản đồ nhà xưởng','Workshop map')}</figcaption>
        </figure>
      </div>
    </div>
  </section>;
}
