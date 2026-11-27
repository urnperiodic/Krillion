import React from 'react';
import type { DiveBuddyId } from '../types/game';

interface PixelSpriteProps {
  id: DiveBuddyId;
  size?: number;
  className?: string;
}

export const PixelBuddySprite: React.FC<PixelSpriteProps> = ({
  id,
  size = 48,
  className = '',
}) => {
  switch (id) {
    case 'krill':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Antennae */}
          <rect x="11" y="2" width="3" height="1" fill="#ff9e85" />
          <rect x="10" y="3" width="2" height="1" fill="#ff8364" />
          <rect x="12" y="4" width="3" height="1" fill="#ff9e85" />
          {/* Head & Carapace */}
          <rect x="8" y="4" width="4" height="3" fill="#ff6b4a" />
          <rect x="9" y="4" width="2" height="1" fill="#ff967d" />
          <rect x="11" y="5" width="1" height="1" fill="#04111f" />
          <rect x="11" y="4" width="1" height="1" fill="#ffffff" />
          {/* Segmented body */}
          <rect x="5" y="5" width="3" height="3" fill="#ff6b4a" />
          <rect x="6" y="5" width="2" height="1" fill="#ff967d" />
          <rect x="3" y="6" width="3" height="3" fill="#e85435" />
          <rect x="4" y="6" width="1" height="1" fill="#ff8364" />
          {/* Tail */}
          <rect x="1" y="8" width="3" height="2" fill="#d94426" />
          <rect x="0" y="7" width="2" height="1" fill="#ff8364" />
          <rect x="0" y="10" width="2" height="1" fill="#ff8364" />
          {/* Swimmeret legs */}
          <rect x="5" y="9" width="1" height="2" fill="#ff9e85" />
          <rect x="7" y="8" width="1" height="3" fill="#ff9e85" />
          <rect x="9" y="7" width="1" height="3" fill="#ff9e85" />
          <rect x="11" y="7" width="1" height="2" fill="#ff9e85" />
        </svg>
      );

    case 'pufferfish':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Spines */}
          <rect x="7" y="1" width="2" height="1" fill="#fde047" />
          <rect x="3" y="3" width="1" height="1" fill="#fde047" />
          <rect x="12" y="3" width="1" height="1" fill="#fde047" />
          <rect x="7" y="14" width="2" height="1" fill="#fde047" />
          {/* Round body */}
          <rect x="4" y="3" width="8" height="10" fill="#facc15" />
          <rect x="3" y="5" width="10" height="6" fill="#facc15" />
          <rect x="5" y="8" width="6" height="4" fill="#fef9c3" />
          {/* Spots */}
          <rect x="5" y="4" width="1" height="1" fill="#ca8a04" />
          <rect x="8" y="4" width="1" height="1" fill="#ca8a04" />
          <rect x="6" y="6" width="1" height="1" fill="#ca8a04" />
          {/* Tail & fin */}
          <rect x="1" y="6" width="2" height="4" fill="#eab308" />
          <rect x="7" y="8" width="2" height="2" fill="#eab308" />
          {/* Eye & mouth */}
          <rect x="10" y="5" width="2" height="2" fill="#ffffff" />
          <rect x="11" y="6" width="1" height="1" fill="#04111f" />
          <rect x="13" y="8" width="1" height="1" fill="#ca8a04" />
        </svg>
      );

    case 'moon_jelly':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Bell */}
          <rect x="4" y="2" width="8" height="2" fill="#7dd3fc" />
          <rect x="3" y="4" width="10" height="3" fill="#38bdf8" />
          <rect x="5" y="3" width="2" height="1" fill="#e0f2fe" />
          <rect x="9" y="3" width="2" height="1" fill="#e0f2fe" />
          <rect x="2" y="7" width="12" height="1" fill="#bae6fd" />
          {/* Tentacles */}
          <rect x="4" y="8" width="1" height="6" fill="#7dd3fc" />
          <rect x="6" y="8" width="1" height="7" fill="#38bdf8" />
          <rect x="9" y="8" width="1" height="7" fill="#38bdf8" />
          <rect x="11" y="8" width="1" height="5" fill="#7dd3fc" />
          <rect x="7" y="9" width="2" height="4" fill="#e0f2fe" />
        </svg>
      );

    case 'giant_squid':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Mantle & fins */}
          <rect x="7" y="1" width="2" height="2" fill="#f472b6" />
          <rect x="5" y="2" width="6" height="2" fill="#ec4899" />
          <rect x="6" y="4" width="4" height="5" fill="#f472b6" />
          <rect x="7" y="4" width="2" height="3" fill="#fbcfe8" />
          {/* Eyes */}
          <rect x="5" y="8" width="2" height="2" fill="#ffffff" />
          <rect x="9" y="8" width="2" height="2" fill="#ffffff" />
          <rect x="6" y="9" width="1" height="1" fill="#04111f" />
          <rect x="9" y="9" width="1" height="1" fill="#04111f" />
          {/* Tentacles */}
          <rect x="4" y="10" width="1" height="5" fill="#db2777" />
          <rect x="6" y="10" width="1" height="4" fill="#f472b6" />
          <rect x="9" y="10" width="1" height="4" fill="#f472b6" />
          <rect x="11" y="10" width="1" height="5" fill="#db2777" />
          <rect x="3" y="14" width="1" height="1" fill="#fbcfe8" />
          <rect x="12" y="14" width="1" height="1" fill="#fbcfe8" />
        </svg>
      );

    case 'dumbo_octopus':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Ear fins */}
          <rect x="1" y="4" width="3" height="2" fill="#fdba74" />
          <rect x="12" y="4" width="3" height="2" fill="#fdba74" />
          {/* Head */}
          <rect x="5" y="3" width="6" height="2" fill="#fb923c" />
          <rect x="4" y="5" width="8" height="6" fill="#fb923c" />
          <rect x="6" y="4" width="3" height="1" fill="#fed7aa" />
          {/* Eyes */}
          <rect x="5" y="7" width="2" height="2" fill="#04111f" />
          <rect x="9" y="7" width="2" height="2" fill="#04111f" />
          <rect x="5" y="7" width="1" height="1" fill="#ffffff" />
          <rect x="9" y="7" width="1" height="1" fill="#ffffff" />
          {/* Webbed skirt */}
          <rect x="3" y="11" width="10" height="2" fill="#ea580c" />
          <rect x="4" y="13" width="2" height="1" fill="#fb923c" />
          <rect x="7" y="13" width="2" height="1" fill="#fb923c" />
          <rect x="10" y="13" width="2" height="1" fill="#fb923c" />
        </svg>
      );

    case 'anglerfish':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Glowing lure */}
          <rect x="9" y="2" width="3" height="1" fill="#94a3b8" />
          <rect x="12" y="3" width="1" height="2" fill="#94a3b8" />
          <rect x="12" y="5" width="2" height="2" fill="#38e8ff" />
          <rect x="13" y="5" width="1" height="1" fill="#ffffff" />
          {/* Body */}
          <rect x="3" y="5" width="8" height="7" fill="#6b21a8" />
          <rect x="4" y="4" width="6" height="9" fill="#7e22ce" />
          <rect x="1" y="6" width="2" height="5" fill="#581c87" />
          {/* Eye */}
          <rect x="8" y="6" width="2" height="2" fill="#fef08a" />
          <rect x="9" y="7" width="1" height="1" fill="#04111f" />
          {/* Teeth & Jaw */}
          <rect x="8" y="10" width="4" height="2" fill="#3b0764" />
          <rect x="9" y="9" width="1" height="1" fill="#ffffff" />
          <rect x="11" y="9" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="11" width="1" height="1" fill="#ffffff" />
        </svg>
      );

    case 'coelacanth':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Lobed fins */}
          <rect x="6" y="3" width="3" height="2" fill="#10b981" />
          <rect x="5" y="11" width="3" height="2" fill="#10b981" />
          {/* Armored body */}
          <rect x="3" y="5" width="10" height="6" fill="#059669" />
          <rect x="13" y="6" width="2" height="4" fill="#047857" />
          <rect x="1" y="6" width="2" height="4" fill="#34d399" />
          <rect x="0" y="5" width="1" height="6" fill="#10b981" />
          {/* Silver-white scales */}
          <rect x="5" y="6" width="1" height="1" fill="#a7f3d0" />
          <rect x="7" y="7" width="1" height="1" fill="#a7f3d0" />
          <rect x="9" y="6" width="1" height="1" fill="#a7f3d0" />
          <rect x="6" y="9" width="1" height="1" fill="#a7f3d0" />
          {/* Eye */}
          <rect x="11" y="6" width="2" height="2" fill="#fef08a" />
          <rect x="12" y="7" width="1" height="1" fill="#04111f" />
        </svg>
      );

    case 'leviathan':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Red crown crest */}
          <rect x="10" y="1" width="2" height="3" fill="#ff6b4a" />
          <rect x="8" y="2" width="2" height="2" fill="#ff6b4a" />
          {/* Serpentine bioluminescent oarfish */}
          <rect x="9" y="4" width="5" height="3" fill="#38e8ff" />
          <rect x="5" y="6" width="5" height="3" fill="#0ea5e9" />
          <rect x="2" y="8" width="5" height="3" fill="#38e8ff" />
          <rect x="1" y="11" width="4" height="2" fill="#0284c7" />
          <rect x="10" y="5" width="2" height="1" fill="#ffffff" />
          <rect x="6" y="7" width="2" height="1" fill="#e0f2fe" />
          <rect x="3" y="9" width="2" height="1" fill="#e0f2fe" />
          {/* Eye */}
          <rect x="12" y="5" width="1" height="1" fill="#04111f" />
        </svg>
      );
  }
};
