import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, footer, maxWidth = '560px' }) {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(0,0,0,0.82)',
        backdropFilter: 'blur(6px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        boxSizing: 'border-box',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#0f1623',
          border: '1px solid #263650',
          borderRadius: '18px',
          width: '100%',
          maxWidth: maxWidth,
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '20px 24px',
          borderBottom: '1px solid #1e2d45',
          flexShrink: 0,
          background: '#0f1623',
        }}>
          <h3 style={{
            fontFamily: 'Syne, sans-serif',
            fontSize: '18px',
            fontWeight: 700,
            color: '#e2eaf8',
            margin: 0,
          }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: '#161e2e',
              border: '1px solid #1e2d45',
              color: '#7a90b8',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              minWidth: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s',
              flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#e2eaf8'; e.currentTarget.style.borderColor = '#263650'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#7a90b8'; e.currentTarget.style.borderColor = '#1e2d45'; }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div style={{
          padding: '24px',
          overflowY: 'auto',
          overflowX: 'hidden',
          flex: 1,
        }}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'flex-end',
            padding: '16px 24px',
            borderTop: '1px solid #1e2d45',
            flexShrink: 0,
            background: '#0f1623',
          }}>
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
