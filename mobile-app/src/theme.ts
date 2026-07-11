export const THEME = {
  colors: {
    // Frutiger Aero light fresh theme colors
    background: '#E6F4F8',        // Fallback solid light background
    bgGradientStart: '#E8F5E9',   // Soft mint green
    bgGradientEnd: '#E3F2FD',     // Soft sky blue
    cardBg: 'rgba(255, 255, 255, 0.72)',  // Semi-transparent glassy card background
    cardBorder: 'rgba(255, 255, 255, 0.6)',
    inputBg: 'rgba(255, 255, 255, 0.8)',
    text: '#1E293B',             // Slate dark grey for strong contrast
    textMuted: '#64748B',        // Muted grey text
    
    // Frutiger Aero highlight colors
    cyan: '#0284C7',             // Glossy sky blue
    magenta: '#DB2777',          // Soft raspberry magenta
    purple: '#7C3AED',           // Fresh lavender purple
    green: '#16A34A',            // Fresh health green
    yellow: '#D97706',           // Golden sunset yellow
    red: '#DC2626',              // Soft crimson red
    blue: '#2563EB',             // Royal water blue
    
    // Status colors mapping (pastel but readable)
    status: {
      menunggu: '#D97706',
      diproses: '#0284C7',
      selesai: '#16A34A',
      dibatalkan: '#DC2626',
    }
  },
  glass: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  typography: {
    fontFamily: 'System',
  }
};
