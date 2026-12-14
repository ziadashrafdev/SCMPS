'use client';

import { CustomShader, Shader } from 'shaders/react';
import { useEffect, useState } from 'react';

import { ParkingZone } from './parking-zone';

type ThemePalette = {
  backgroundColor: string;
  surfaceColor: string;
  laneColor: string;
  lineColor: string;
  accentColor: string;
  carColor: string;
};

const initialPalette: ThemePalette = {
  backgroundColor: '#f9fafb',
  surfaceColor: '#ffffff',
  laneColor: '#f3f4f6',
  lineColor: '#6b7280',
  accentColor: '#3b82f6',
  carColor: '#333333',
};

function readThemeColor(token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(--${token})`;
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  document.body.append(probe);

  const resolvedColor = getComputedStyle(probe).color;
  probe.remove();

  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { colorSpace: 'srgb' });
  if (!context) {
    throw new Error('Could not create a canvas to resolve the theme palette.');
  }

  context.fillStyle = resolvedColor;
  context.fillRect(0, 0, 1, 1);
  const channels = context.getImageData(0, 0, 1, 1).data;
  if (channels.length < 3) {
    throw new Error(`Could not resolve the --${token} theme color.`);
  }

  return `#${Array.from(channels.slice(0, 3), (channel) =>
    Math.round(Number(channel)).toString(16).padStart(2, '0'),
  ).join('')}`;
}

function readThemePalette(): ThemePalette {
  return {
    backgroundColor: readThemeColor('muted'),
    surfaceColor: readThemeColor('card'),
    laneColor: readThemeColor('secondary'),
    lineColor: readThemeColor('muted-foreground'),
    accentColor: readThemeColor('primary'),
    carColor: readThemeColor('foreground'),
  };
}

export function ParkingShaderScene() {
  const [palette, setPalette] = useState(initialPalette);

  useEffect(() => {
    const updatePalette = () => setPalette(readThemePalette());
    updatePalette();

    const observer = new MutationObserver(updatePalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-label='Animated top-down parking lot with available spaces and moving traffic'
      className='parking-shader flex items-center justify-center'
      role='img'
    >
      <Shader
        className='parking-zone-canvas'
        colorSpace='srgb'
        disableTelemetry
      >
        <CustomShader
          src={ParkingZone}
          {...palette}
          scanPeriod={6}
          speed={0.7}
        />
      </Shader>
    </div>
  );
}
