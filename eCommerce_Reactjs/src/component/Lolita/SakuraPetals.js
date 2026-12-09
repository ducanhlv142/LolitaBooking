import React, { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

// Cánh hoa anh đào rơi nhẹ trên toàn trang. Tự tắt khi người dùng bật "giảm chuyển động".
function SakuraPetals({ count = 10 }) {
    const location = useLocation()
    const petals = useMemo(() => Array.from({ length: count }).map((_, i) => {
        const r = (n) => {
            const x = Math.sin((i + 1) * 9301 + n * 49297) * 233280
            return x - Math.floor(x)
        }
        return {
            left: `${Math.round(r(1) * 100)}%`,
            animationDuration: `${10 + r(2) * 12}s`,
            animationDelay: `${-r(3) * 20}s`,
            transform: `scale(${0.6 + r(4) * 0.8})`,
            '--lo-drift': `${Math.round(r(5) * 160 - 40)}px`,
            opacity: 0.45 + r(6) * 0.4,
        }
    }), [count])
    // Trang quản trị thì không cần hiệu ứng
    if (location.pathname.startsWith('/admin')) return null
    return (
        <div className="lo-sakura" aria-hidden="true">
            {petals.map((style, i) => <span key={i} style={style} />)}
        </div>
    )
}

export default SakuraPetals;
