import React from 'react';

export const BackgroundWatermark = () => {
  return (
    <div 
      className="fixed inset-0 pointer-events-none z-0 opacity-5"
      style={{
        backgroundImage: 'url(/jl-watermark.png)',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right bottom',
        backgroundSize: '300px auto'
      }}
      aria-hidden="true"
    />
  );
};

export default BackgroundWatermark;