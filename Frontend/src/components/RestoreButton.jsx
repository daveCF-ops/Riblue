import { UserCheck } from 'lucide-react';

export default function RestoreButton({ disabled, onClick }) {
  return <button type="button" className="btn-accion catalog-positive-action" title="Activar" aria-label="Activar"
    disabled={disabled} onClick={onClick}>
    <UserCheck size={16} aria-hidden="true" />
  </button>;
}
