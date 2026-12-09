import React from 'react';

// Linh vật gốc của shop: bé thỏ mặc váy lolita (tự vẽ, không dùng nhân vật có bản quyền)
function Mascot({ className, title = 'Bé thỏ lolita của shop' }) {
    return (
        <svg className={className} viewBox="0 0 200 240" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
            <title>{title}</title>
            {/* tai */}
            <g>
                <ellipse cx="74" cy="48" rx="16" ry="44" fill="#fff" stroke="#f3b6cf" strokeWidth="3" transform="rotate(-12 74 48)" />
                <ellipse cx="74" cy="52" rx="7" ry="30" fill="#ffd6e7" transform="rotate(-12 74 52)" />
                <ellipse cx="126" cy="48" rx="16" ry="44" fill="#fff" stroke="#f3b6cf" strokeWidth="3" transform="rotate(12 126 48)" />
                <ellipse cx="126" cy="52" rx="7" ry="30" fill="#ffd6e7" transform="rotate(12 126 52)" />
            </g>
            {/* váy xoè */}
            <path d="M58 150 L142 150 L176 214 Q100 236 24 214 Z" fill="#ffd6e7" stroke="#e85d9a" strokeWidth="3" strokeLinejoin="round" />
            <path d="M28 208 Q38 220 48 210 Q58 222 68 212 Q78 224 88 213 Q100 225 112 213 Q122 224 132 212 Q142 222 152 210 Q162 220 172 208" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            <path d="M44 186 L156 186" stroke="#b79ce8" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
            {/* thân áo + yếm */}
            <rect x="66" y="128" width="68" height="34" rx="14" fill="#fff" stroke="#e85d9a" strokeWidth="3" />
            <path d="M84 132 h32 v20 q-16 8 -32 0z" fill="#fff0f6" stroke="#f3b6cf" strokeWidth="2" />
            {/* nơ cổ */}
            <path d="M100 132 C90 122 78 124 80 132 C82 140 92 138 100 132 Z M100 132 C110 122 122 124 120 132 C118 140 108 138 100 132 Z" fill="#e85d9a" />
            <circle cx="100" cy="132" r="4" fill="#c2185b" />
            {/* đầu */}
            <circle cx="100" cy="98" r="40" fill="#fff" stroke="#f3b6cf" strokeWidth="3" />
            {/* mái tóc / mũ headdress */}
            <path d="M64 82 Q100 46 136 82 Q120 70 100 72 Q80 70 64 82 Z" fill="#b79ce8" />
            <path d="M66 80 Q70 74 74 80 Q78 74 82 80 Q86 74 90 80 Q94 74 98 80 Q102 74 106 80 Q110 74 114 80 Q118 74 122 80 Q126 74 130 80 Q134 74 136 80" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            {/* nơ trên đầu */}
            <path d="M128 66 C120 52 106 54 110 64 C112 72 122 72 128 66 Z M128 66 C140 56 152 62 146 70 C142 76 132 72 128 66 Z" fill="#e85d9a" />
            <circle cx="128" cy="66" r="4" fill="#c2185b" />
            {/* mắt to kiểu anime */}
            <g>
                <ellipse cx="85" cy="102" rx="8" ry="10" fill="#5b3b4c" />
                <ellipse cx="115" cy="102" rx="8" ry="10" fill="#5b3b4c" />
                <circle cx="88" cy="98" r="3.2" fill="#fff" />
                <circle cx="118" cy="98" r="3.2" fill="#fff" />
                <circle cx="83" cy="106" r="1.6" fill="#fff" />
                <circle cx="113" cy="106" r="1.6" fill="#fff" />
            </g>
            {/* má hồng + miệng */}
            <ellipse cx="74" cy="116" rx="7" ry="4" fill="#ffb3cf" opacity=".8" />
            <ellipse cx="126" cy="116" rx="7" ry="4" fill="#ffb3cf" opacity=".8" />
            <path d="M95 116 Q100 121 105 116" fill="none" stroke="#c2185b" strokeWidth="2.5" strokeLinecap="round" />
            {/* tay ôm tim */}
            <path d="M100 176 C92 168 82 172 86 180 C88 186 100 192 100 192 C100 192 112 186 114 180 C118 172 108 168 100 176 Z" fill="#e85d9a" />
            <circle cx="84" cy="176" r="7" fill="#fff" stroke="#f3b6cf" strokeWidth="2" />
            <circle cx="116" cy="176" r="7" fill="#fff" stroke="#f3b6cf" strokeWidth="2" />
            {/* lấp lánh */}
            <path d="M170 40 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#b79ce8" />
            <path d="M28 70 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#e85d9a" />
        </svg>
    );
}

export default Mascot;
