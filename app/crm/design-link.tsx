import { designUrl } from './design-url';
export function DesignLink({value}: {value?: string}) {
  const href = designUrl(value);
  return href ? <a className="crm-design-link" href={href} target="_blank" rel="noopener noreferrer">Xem thiết kế <span aria-hidden="true">↗</span></a>
    : <span className="crm-design-empty">{value?.trim() || 'Chưa cập nhật'}</span>;
}
