import './profile.css';
import type { Metadata } from 'next';
import { ProfileViewer } from './profile-viewer';

export const metadata: Metadata = {
  title:'Hồ sơ năng lực | Color C',
  description:'Xem hồ sơ năng lực Color C, từ đội ngũ, máy móc và dịch vụ đến các dự án thiết kế, in ấn và thi công quảng cáo.',
  alternates:{canonical:'https://www.colorcenter.com.vn/hosonangluc'},
};

export default function CapabilityProfile() {
  return <ProfileViewer/>;
}
