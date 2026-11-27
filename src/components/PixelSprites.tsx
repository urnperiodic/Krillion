import React from 'react';
import type { DiveBuddyId, RarityTierId } from '../types/game';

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

interface TierCreatureSpriteProps {
  tier: RarityTierId;
  size?: number;
  className?: string;
}

export const TierCreatureSprite: React.FC<TierCreatureSpriteProps> = ({
  tier,
  size = 48,
  className = '',
}) => {
  switch (tier) {
    case 'plankton':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Floating bioluminescent plankton / copepod */}
          <rect x="4" y="3" width="2" height="1" fill="#cbd5e1" />
          <rect x="10" y="3" width="2" height="1" fill="#cbd5e1" />
          <rect x="6" y="4" width="4" height="2" fill="#94b8cc" />
          <rect x="5" y="6" width="6" height="4" fill="#cbd5e1" />
          <rect x="6" y="7" width="4" height="2" fill="#f1f5f9" />
          <rect x="7" y="7" width="1" height="1" fill="#082032" />
          <rect x="6" y="10" width="4" height="2" fill="#94b8cc" />
          <rect x="5" y="12" width="1" height="2" fill="#64748b" />
          <rect x="10" y="12" width="1" height="2" fill="#64748b" />
          <rect x="7" y="12" width="2" height="2" fill="#94b8cc" />
        </svg>
      );

    case 'too_clever':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Golden spotted puffer */}
          <rect x="7" y="2" width="2" height="1" fill="#fde047" />
          <rect x="4" y="4" width="8" height="8" fill="#facc15" />
          <rect x="3" y="5" width="10" height="6" fill="#eab308" />
          <rect x="5" y="5" width="6" height="4" fill="#fde047" />
          <rect x="5" y="9" width="6" height="3" fill="#fef9c3" />
          <rect x="1" y="6" width="2" height="4" fill="#ca8a04" />
          <rect x="10" y="6" width="2" height="2" fill="#ffffff" />
          <rect x="11" y="6" width="1" height="1" fill="#04111f" />
          <rect x="7" y="13" width="2" height="1" fill="#eab308" />
        </svg>
      );

    case 'schooler':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Glowing electric cyan schooling fish */}
          <rect x="5" y="4" width="6" height="1" fill="#7dd3fc" />
          <rect x="3" y="5" width="9" height="6" fill="#38e8ff" />
          <rect x="4" y="6" width="7" height="4" fill="#67f2ff" />
          <rect x="12" y="6" width="2" height="4" fill="#0ea5e9" />
          <rect x="14" y="5" width="2" height="6" fill="#38e8ff" />
          <rect x="2" y="6" width="1" height="4" fill="#0ea5e9" />
          <rect x="5" y="7" width="1" height="1" fill="#04111f" />
          <rect x="4" y="6" width="1" height="1" fill="#ffffff" />
          <rect x="7" y="11" width="3" height="1" fill="#0ea5e9" />
        </svg>
      );

    case 'rare':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 20 26"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Iconic glowing crimson-red Giant Squid (exact krillion.io Rare sprite!) */}
          {/* Flowing upward tentacles */}
          <rect x="4" y="1" width="1" height="4" fill="#ff3b4f" />
          <rect x="5" y="4" width="1" height="5" fill="#ff5e6c" />
          <rect x="7" y="0" width="1" height="5" fill="#ff5e6c" />
          <rect x="8" y="4" width="1" height="6" fill="#ff3b4f" />
          <rect x="10" y="2" width="1" height="8" fill="#ff707d" />
          <rect x="12" y="1" width="1" height="5" fill="#ff5e6c" />
          <rect x="11" y="5" width="1" height="5" fill="#ff3b4f" />
          <rect x="14" y="3" width="1" height="5" fill="#ff3b4f" />
          <rect x="13" y="7" width="1" height="4" fill="#ff5e6c" />
          <rect x="6" y="8" width="2" height="3" fill="#ff3b4f" />
          <rect x="12" y="9" width="2" height="2" fill="#ff3b4f" />
          {/* Head & collar */}
          <rect x="7" y="11" width="6" height="3" fill="#ff3b4f" />
          <rect x="8" y="11" width="4" height="2" fill="#ff707d" />
          {/* Mantle body */}
          <rect x="7" y="14" width="6" height="6" fill="#e11d48" />
          <rect x="8" y="14" width="4" height="5" fill="#ff3b4f" />
          <rect x="9" y="15" width="2" height="3" fill="#ff8590" />
          {/* Side arrow fins */}
          <rect x="5" y="18" width="2" height="3" fill="#ff3b4f" />
          <rect x="13" y="18" width="2" height="3" fill="#ff3b4f" />
          <rect x="6" y="20" width="8" height="2" fill="#e11d48" />
          {/* Pointed tail tip */}
          <rect x="8" y="22" width="4" height="2" fill="#ff3b4f" />
          <rect x="9" y="24" width="2" height="1" fill="#be123c" />
        </svg>
      );

    case 'deep_cut':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Glowing violet abyssal anglerfish */}
          <rect x="9" y="2" width="3" height="1" fill="#c4b5fd" />
          <rect x="12" y="3" width="2" height="2" fill="#43e8ff" />
          <rect x="3" y="5" width="9" height="7" fill="#7c3aed" />
          <rect x="4" y="6" width="7" height="5" fill="#a78bfa" />
          <rect x="1" y="6" width="2" height="5" fill="#5b21b6" />
          <rect x="9" y="6" width="2" height="2" fill="#fef08a" />
          <rect x="10" y="7" width="1" height="1" fill="#04111f" />
          <rect x="9" y="10" width="1" height="2" fill="#ffffff" />
          <rect x="11" y="10" width="1" height="2" fill="#ffffff" />
        </svg>
      );

    case 'one_in_a_krillion':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`pixel-art ${className}`}
          aria-hidden="true"
        >
          {/* Glowing neon pink Krillion sovereign */}
          <rect x="11" y="2" width="3" height="1" fill="#ff9eb5" />
          <rect x="10" y="3" width="2" height="1" fill="#ff4f7b" />
          <rect x="12" y="4" width="3" height="1" fill="#ff9eb5" />
          <rect x="8" y="4" width="4" height="3" fill="#ff2e63" />
          <rect x="9" y="4" width="2" height="1" fill="#ff85a2" />
          <rect x="11" y="5" width="1" height="1" fill="#04111f" />
          <rect x="11" y="4" width="1" height="1" fill="#ffffff" />
          <rect x="5" y="5" width="3" height="3" fill="#ff4f7b" />
          <rect x="6" y="5" width="2" height="1" fill="#ff9eb5" />
          <rect x="3" y="6" width="3" height="3" fill="#e11d48" />
          <rect x="1" y="8" width="3" height="2" fill="#be123c" />
          <rect x="0" y="7" width="2" height="1" fill="#ff4f7b" />
          <rect x="0" y="10" width="2" height="1" fill="#ff4f7b" />
          <rect x="5" y="9" width="1" height="2" fill="#ff9eb5" />
          <rect x="7" y="8" width="1" height="3" fill="#ff9eb5" />
          <rect x="9" y="7" width="1" height="3" fill="#ff9eb5" />
        </svg>
      );

    default:
      return null;
  }
};

