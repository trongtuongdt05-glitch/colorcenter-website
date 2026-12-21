import { getContent } from '../../../lib/colorcenter-server';
import { phoneUrl, quoteUrl } from '../../../lib/site-navigation';
import './catalog.css';

export const metadata = {
  title: 'Thư ngỏ | Color C',
  description: 'Thư ngỏ Color C. Giải pháp bảng hiệu, nhận diện mặt tiền và thi công quảng cáo qua những công trình thực tế.',
  openGraph: {
    title: 'Thư ngỏ Color C',
    description: 'Thiết kế, gia công, in ấn và thi công quảng cáo.',
    images: ['https://www.colorcenter.com.vn/media/catalog-medical.webp'],
  },
};

const projects = [
  {title:'Circle K', image:'circle', detail:'Bảng hiệu mặt tiền cửa hàng'},
  {title:'Chăm da SON', image:'son', detail:'Chữ nổi hắt ánh vàng'},
  {title:'MBV Bank', image:'mbv', detail:'Biển nhận diện điểm giao dịch'},
  {title:'Phân viện Chăn nuôi và Thú y Nam Bộ', image:'vien', detail:'Biển cổng song ngữ'},
];

export default async function AboutPage() {
  const {data} = await getContent();
  return <article className="cc-letter" lang="vi">
    <header className="cc-letter-hero">
      <div className="cc-letter-motion" aria-hidden="true"><span/><span/><span/></div>
      <div className="wrap cc-letter-hero-grid">
        <div className="cc-letter-lead">
          <nav className="breadcrumb cc-letter-kicker" aria-label="Đường dẫn trang"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Thư ngỏ</span></nav>
          <h1>
            <span>Đúng thiết kế.</span>
            <span>Chuẩn thi công.</span>
            <em>Nổi bật sắc màu.</em>
          </h1>
        </div>
        <figure className="cc-letter-cover">
          <img src="/media/catalog-medical.webp" alt="Mặt tiền Medical Gym với bộ chữ phát sáng" fetchPriority="high" width={1440} height={960}/>
        </figure>
      </div>
    </header>

    <div className="wrap cc-letter-sheet" id="thu-ngo">
      <div className="cc-letter-copy cc-letter-reveal">
        <p className="cc-letter-greeting">Kính gửi Quý khách hàng và Quý đối tác,</p>
        <p>Color C đồng hành cùng Quý khách trong việc đưa nhận diện thương hiệu vào không gian thực tế. Từ bảng hiệu đầu tiên của một cửa hàng đến hệ biển cho một điểm giao dịch, chúng tôi chú trọng cách công trình được nhìn thấy, đọc và nhận ra ngay từ mặt tiền.</p>
        <p>Chúng tôi thực hiện <strong>thiết kế, in ấn, gia công và lắp đặt quảng cáo</strong>. Các hạng mục gồm bảng hiệu, chữ nổi, biển hộp đèn, đèn LED và neon, cùng các chi tiết nhận diện nội ngoại thất. Phương án được trao đổi dựa trên mặt bằng, nhu cầu sử dụng và ngân sách của Quý khách.</p>
      </div>

      <section className="cc-letter-work" aria-labelledby="thu-ngo-cong-trinh">
        <h2 id="thu-ngo-cong-trinh">Một vài công trình tiêu biểu</h2>
        <div className="cc-letter-photos">{projects.map(project => <figure key={project.image} className="cc-letter-reveal">
          <img src={`/media/catalog-${project.image}.webp`} alt={`Hình ảnh hạng mục của ${project.title}`} width={780} height={520} loading="lazy"/>
          <figcaption><strong>{project.title}</strong><span>{project.detail}</span></figcaption>
        </figure>)}</div>
      </section>

      <div className="cc-letter-copy cc-letter-signoff cc-letter-reveal">
        <p>Nếu Quý khách đang chuẩn bị khai trương, thay bảng hiệu hoặc làm mới mặt tiền, hãy gửi cho chúng tôi ảnh hiện trạng và hạng mục dự kiến. Color C mong được trao đổi để tìm phương án phù hợp cho công trình của Quý khách.</p>
        <p className="cc-letter-signature">Trân trọng,<br/><strong>Đội ngũ Color C</strong></p>
        <div className="cc-letter-actions"><a className="button" href={quoteUrl()}>Trao đổi về công trình</a><a className="button outline" href="/hosonangluc">Xem hồ sơ năng lực</a><a href={phoneUrl(data.phone)}>{data.phone}</a></div>
      </div>
    </div>
  </article>;
}
