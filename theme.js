/* ==========================================================================
   SiswaOS - Tetapan Tailwind CSS
   Menukar palet asal Tailwind kepada tema "Editorial Akademik"
   (kertas, dakwat, hijau tua, champagne, merah bata) dan fon Fraunces + Inter.
   Nama warna lama (indigo, rose, amber...) dikekalkan supaya HTML tak perlu diubah.
   ========================================================================== */

tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter','sans-serif'], mono: ['Inter','sans-serif'], display: ['Fraunces','Georgia','serif'] },
      colors: {
        bento: { lightBg: '#F5F1E8', darkBg: '#10130F', darkCard: '#171B16' },
        gray: {50:'#FAF8F2',100:'#F1EDE2',200:'#E3DDCD',300:'#CFC7B3',400:'#9A9484',500:'#767063',600:'#575347',700:'#3B3F34',800:'#2A2F26',900:'#1B1D17',950:'#10130F'},
        indigo: {50:'#EEF2EC',100:'#DFE8DD',200:'#C4D4C3',300:'#AFCBB3',400:'#8DB597',500:'#4C7A5E',600:'#24493A',700:'#1A372B',800:'#2F4C3C',900:'#182B21',950:'#17241C'},
        purple: {300:'#AFCBB3',700:'#24493A',950:'#17241C'},
        emerald: {50:'#EFF3EA',100:'#E2EBDC',200:'#CADAC4',300:'#A9C9A6',400:'#B9D0B4',500:'#5C8A62',600:'#3E6B47',700:'#355A3D',800:'#2C4A33',900:'#223A28',950:'#18261B'},
        lime: {50:'#F3F3E6',100:'#EAEBD5',300:'#C9CF9A',400:'#D5DAB0',500:'#A8B06C',800:'#575E2C',900:'#434921',950:'#1E2113'},
        amber: {50:'#F8F2E3',100:'#F2E8CF',300:'#E4D3A8',400:'#D6BF86',500:'#A8853D',700:'#7E622A',800:'#6A5223',950:'#272012'},
        rose: {50:'#F8EDE8',100:'#F2DFD7',200:'#E8CABE',300:'#E0A793',400:'#D4856C',500:'#B4533A',600:'#9C4029',700:'#85351F',800:'#6B2E1F',900:'#4A2218',950:'#2B1812'}
      },
      borderWidth: { 2: '1px' },
      borderRadius: { lg: '4px', xl: '6px', '2xl': '8px', '3xl': '12px' },
      fontWeight: { semibold: '500', bold: '600', extrabold: '600' },
      boxShadow: { neo: '0 1px 2px rgba(27,29,23,.04)', 'neo-sm': 'none', 'neo-dark': '0 24px 60px rgba(0,0,0,.35)' }
    }
  }
};
