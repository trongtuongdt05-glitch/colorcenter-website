const root=process.argv[2]||'https://www.colorcenter.com.vn';
for(const [path,term] of [['/','quảng cáo TP.HCM'],['/dich-vu','Thi công quảng cáo Sài Gòn'],['/dich-vu/bien-quang-cao','Biển quảng cáo TP.HCM']]){
 const res=await fetch(root+path);
 const s=await res.text();
 const checks={http:res.status===200,title:s.match(/<title>(.*?)<\/title>/)?.[1].includes(term),canonical:s.includes('rel="canonical" href="https://www.colorcenter.com.vn'+path+'"'),h1:(s.match(/<h1[ >]/g)||[]).length===1,schema:s.includes('application/ld+json')};
 console.log(path,checks);if(!Object.values(checks).every(Boolean))process.exitCode=1
}
