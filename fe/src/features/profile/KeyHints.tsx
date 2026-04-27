const PIXEL_LG = "'Galmuri11', monospace";

const keyCapBase: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '14px',
  height: '14px',
  background: '#1a2744',
  border: '1px solid rgba(255, 215, 0, 0.5)',
  fontFamily: PIXEL_LG,
  fontWeight: 700,
  fontSize: '8px',
  color: '#ffffff',
};

const keyCapMagenta: React.CSSProperties = {
  ...keyCapBase,
  background: '#4a1a3a',
  border: '1px solid rgba(255, 0, 170, 0.5)',
  color: '#ff66cc',
};

const keyCapCyan: React.CSSProperties = {
  ...keyCapBase,
  background: '#0f2b3d',
  border: '1px solid rgba(0, 212, 255, 0.6)',
  color: '#00d4ff',
};

const labelStyle: React.CSSProperties = {
  fontFamily: PIXEL_LG,
  fontSize: '9px',
  color: 'rgba(255, 255, 255, 0.6)',
};

const dotStyle: React.CSSProperties = {
  color: 'rgba(255, 215, 0, 0.3)',
  fontFamily: PIXEL_LG,
  fontSize: '9px',
};

export default function KeyHints() {
  return (
    <div
      style={{
        padding: '5px 8px',
        background: '#0a0e1f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', gap: '1px' }}>
        {['W', 'A', 'S', 'D'].map((k) => (
          <span key={k} style={keyCapBase}>{k}</span>
        ))}
      </div>
      <span style={labelStyle}>이동</span>
      <span style={dotStyle}>·</span>
      <span style={keyCapMagenta}>E</span>
      <span style={labelStyle}>상호작용</span>
      <span style={dotStyle}>·</span>
      <span style={keyCapCyan}>V</span>
      <span style={labelStyle}>시점</span>
    </div>
  );
}
