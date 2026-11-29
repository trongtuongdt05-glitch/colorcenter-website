import { getContent } from '../../../lib/colorcenter-server';
import { publicEntries, phoneUrl, quoteUrl } from '../../../lib/site-navigation';
import './catalog.css';

export const metadata = {
  title: 'Catalogue dịch vụ và dự án | Color C',
  description: 'Xem nhanh các dịch vụ thiết kế, gia công, in ấn và thi công quảng cáo của Color C cùng hình ảnh công trình tiêu biểu.',
  openGraph: {
    title: 'Catalogue Color C',
    description: 'Dịch vụ quảng cáo và công trình tiêu biểu của Color C.',
    images: ['https://www.colorcenter.com.vn/media/catalog-medical.webp'],
  },
};

const projects = [
  {title:'Medical Gym', slugs:['medical-gym','thi-cong-cho-medical-gym'], image:'medical', detail:'Chữ nổi phát sáng theo từng tầng mặt tiền.'},
  {title:'Circle K', slugs:['he-thong-cua-hang-circle-k','circle-k'], image:'circle', detail:'Bảng hiệu mặt tiền theo nhận diện đỏ, trắng và cam.'},
  {title:'Chăm da SON', slugs:['cham-da-son'], image:'son', detail:'Bảng hiệu chữ nổi hắt ánh vàng trên nền trắng.'},
  {title:'MBV Bank', slugs:['mbv-bank'], image:'mbv', detail:'Hệ biển nhận diện mặt tiền điểm giao dịch.'},
  {title:'Phân viện Chăn nuôi và Thú y Nam Bộ', slugs:['vien-chan-nuoi-va-thu-y-viet-nam', 'phan-vien-chan-nuoi-va-thu-y-nam-bo'], image:'vien', detail:'Biển cổng khổ lớn trình bày tên đơn vị bằng hai ngôn ngữ.'},
];

export default async function AboutPage() {
  const {data} = await getContent();
  const services = publicEntries(data.services);
  const published = publicEntries(data.projects);
  return <div className="catalog">
    <section className="catalog-hero">
      <div className="wrap catalog-hero-inner">
        <div className="catalog-hero-copy">
          <p className="kicker">Catalogue Color C</p>
          <h1>Thiết kế &amp; thi công quảng cáo</h1>
          <p className="catalog-intro">Bảng hiệu, nhận diện mặt tiền và ấn phẩm quảng cáo cho cửa hàng, văn phòng và doanh nghiệp.</p>
          <div className="catalog-actions">
            <a className="button" href="#catalog-du-an">Xem công trình</a>
            <a className="catalog-hero-link" href={quoteUrl()}>Nhận tư vấn</a>
          </div>
        </div>
        <figure><img src="/media/catalog-medical.webp" alt="Mặt tiền Medical Gym với bộ chữ phát sáng" fetchPriority="high" width={1440} height={960}/><figcaption>Medical Gym · Chữ nổi mặt tiền</figcaption></figure>
      </div>
    </section>

    <nav className="wrap catalog-nav" aria-label="Mục lục catalogue">
      <a href="#catalog-dich-vu">Dịch vụ</a><a href="#catalog-du-an">Dự án tiêu biểu</a><a href="#catalog-lien-he">Liên hệ</a>
    </nav>

    <section className="wrap catalog-section" id="catalog-dich-vu">
      <h2>Dịch vụ của Color C</h2>
      <div className="catalog-services">{services.map(service => <a className="catalog-service" key={service.slug} href={`/dich-vu/${service.slug}`}>
        {service.image && <img src={service.image} alt="" loading="lazy"/>}
        <div><h3>{service.title}</h3><p>{service.description}</p></div>
      </a>)}</div>
    </section>

    <section className="wrap catalog-section" id="catalog-du-an">
      <div className="catalog-heading"><h2>Dự án tiêu biểu</h2><a className="text-link" href="/du-an">Xem tất cả dự án</a></div>
      <div className="catalog-projects">{projects.map(project => {
        const match = published.find(item => project.slugs.includes(item.slug));
        return <article className="catalog-project" key={project.image}>
          <img src={`/media/catalog-${project.image}.webp`} alt={`Bảng hiệu ${project.title}`} loading="lazy"/>
          <div><h3>{project.title}</h3><p>{project.detail}</p>
            {match && <a className="text-link" href={`/du-an/${match.slug}`} aria-label={`Xem dự án ${project.title}`}>Xem dự án</a>}
          </div>
        </article>;
      })}</div>
    </section>

    <section className="wrap catalog-section" id="catalog-lien-he">
      <div className="catalog-contact"><div><h2>Trao đổi về công trình của bạn</h2><p>Gửi ảnh mặt bằng, kích thước dự kiến và hạng mục cần làm để Color C tư vấn.</p></div>
        <div className="catalog-actions"><a className="button" href={quoteUrl()}>Yêu cầu báo giá</a><a className="text-link" href={phoneUrl(data.phone)}>{data.phone}</a></div>
      </div>
    </section>
  </div>;
}
