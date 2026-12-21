const root='https://www.colorcenter.com.vn';
type Info={address:string;phone:string;email:string;logo:string};
export function ccMeta(path:string,title:string,description:string){
 const url=root+path;
 return {title,description,alternates:{canonical:url},openGraph:{type:'website' as const,locale:'vi_VN',siteName:'Color C',url,title,description}};
}
export const signMeta=ccMeta('/dich-vu/bien-quang-cao','Biển quảng cáo TP.HCM | Bảng hiệu chữ nổi, hộp đèn – Color C','Chọn biển quảng cáo mặt tiền, chữ nổi hoặc hộp đèn theo tầm nhìn và ánh sáng. Xem công trình MBV, DiDiGo, Baeby và gửi kích thước để Color C báo giá.');
export function ColorGuide({mode,data,en=false}:{mode:'home'|'list'|'sign';data:Info;en?:boolean}){
 const org={'@type':'LocalBusiness','@id':root+'/#business',name:'Color C',alternateName:'Color Center',url:root+'/',address:data.address,telephone:data.phone,email:data.email,areaServed:'Thành phố Hồ Chí Minh',logo:/^(https?:\/\/|\/[^/])/.test(data.logo)?new URL(data.logo,root).href:undefined};
 const graph:object[]=[org];
 if(mode==='sign')graph.push({'@type':'Service',name:'Thi công biển quảng cáo',url:root+'/dich-vu/bien-quang-cao',provider:{'@id':org['@id']},areaServed:org.areaServed},{'@type':'BreadcrumbList',itemListElement:['Trang chủ','Dịch vụ','Biển quảng cáo'].map((name,i)=>({'@type':'ListItem',position:i+1,name,item:root+['/','/dich-vu','/dich-vu/bien-quang-cao'][i]}))});
 return <>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}}/>
 {!en && <section className="section"><div className="wrap" style={{maxWidth:900,lineHeight:1.75}}>
 {mode==='home'?<>
 <h2>Thiết kế, in ấn và thi công quảng cáo tại TP.HCM</h2>
 <p>Bạn sắp khai trương cửa hàng hay cần làm mới mặt tiền? Color C có văn phòng tại Tân Bình và xưởng ở Thới An. Bạn có thể xem <a href="/dich-vu/bien-quang-cao"><u>các mẫu biển quảng cáo</u></a> hoặc tham khảo <a href="/du-an"><u>công trình đã thi công</u></a> trước khi chọn phương án.</p>
 </>:mode==='list'?<>
 <h2>Thi công quảng cáo ở Sài Gòn cần chuẩn bị gì?</h2>
 <p>Với cửa hàng mới, hãy chụp mặt tiền từ hai hướng khách đi tới. Nếu có mái hiên, chụp thêm lúc mái mở hết để xem phần nào có thể che tên cửa hàng. Color C dùng những góc nhìn này để tư vấn vị trí <a href="/dich-vu/bien-quang-cao"><u>biển quảng cáo mặt tiền</u></a>.</p>
 <p>Khi thay bảng hiệu, hãy gửi thêm ảnh khung cũ và cho biết những phần muốn giữ lại. Nếu cần làm đồng bộ cửa kính và quầy tiếp khách, bạn có thể gửi kèm tệp logo để đối chiếu màu khi <a href="/dich-vu/in-an"><u>in decal</u></a> và <a href="/dich-vu/gia-cong"><u>gia công chữ nổi</u></a>.</p>
 <a className="text-link" href="/lien-he">Trao đổi hạng mục cần thi công</a>
 </>:<>
 <h2>Chọn biển quảng cáo nào cho mặt tiền của bạn?</h2>
 <h3>Cửa hàng có mái hiên</h3>
 <p>Đứng ngay trước cửa, bạn có thể đọc rõ tên tiệm. Nhưng đi dọc vỉa hè, phần mái lại có thể che hết dòng chữ. Một hộp đèn đặt vuông góc với tường giúp khách nhìn thấy tên tiệm từ bên hông. Xem <a href="/du-an/baeby"><u>biển Baeby dưới mái hiên</u></a>.</p>
 <h3>Mặt tiền rộng hoặc nằm ở góc đường</h3>
 <p>Thử nhìn từ phía đối diện và từ đường bên. Với <a href="/du-an/mbv-bank"><u>biển hiệu ngân hàng MBV</u></a>, dải đỏ chạy qua góc nhà, còn bộ chữ trên mái tạo thêm một điểm nhận biết từ xa. Nếu trước cửa có cây, nên đánh dấu vị trí tán cây trên ảnh trước khi căn logo.</p>
 <h3>Cần thể hiện cả tên công ty và thương hiệu</h3>
 <p>Ở <a href="/du-an/didigo"><u>mặt tiền DiDiGo</u></a>, tên công ty nằm trên cùng, biểu tượng và tên thương hiệu ở giữa, địa chỉ và điện thoại phía dưới. Với bảng hiệu mica chữ nổi, hãy xem thử bản phối trên ảnh toàn cảnh để kiểm tra khoảng cách giữa các dòng.</p>
 <h2>Báo giá làm bảng hiệu phụ thuộc vào đâu?</h2>
 <p>Hai bảng cùng chiều ngang vẫn có thể khác chi phí do phần nền, số lượng chữ, cách chiếu sáng, độ cao lắp đặt và công tháo bảng cũ. Khi so sánh báo giá, hãy kiểm tra từng hạng mục, nhất là phần khung và điện cho biển sáng.</p>
 <p>Gửi Color C ảnh mặt tiền, chiều ngang và chiều cao dự kiến, địa chỉ lắp đặt tại TP.HCM cùng mẫu logo nếu có. Đội ngũ sẽ tư vấn bố cục, vật liệu và báo giá theo nhu cầu.</p>
 <a className="button" href="/lien-he?dich-vu=Bi%E1%BB%83n%20qu%E1%BA%A3ng%20c%C3%A1o#bao-gia">Nhận báo giá biển quảng cáo</a>
 </>}
 </div></section>}
 </>
}
