import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

// Các phần tử tự "nổi lên" khi cuộn tới. Thêm selector vào đây là có hiệu ứng.
const REVEAL_SELECTOR = [
    '.main_title', '.single-feature', '.single-product', '.single-blog',
    '.lo-lookbook-item', '.lo-marquee', '.rental-box', '.lo-footer .col-lg-4',
    '.lo-footer .col-lg-3', '.lo-footer .col-lg-2', '.s_product_img', '.s_product_text',
].join(',')

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Hiệu ứng chuyển động toàn trang (không áp dụng cho trang admin):
// - cuộn tới đâu nội dung hiện dần tới đó (stagger theo thứ tự anh em)
// - thẻ sản phẩm nghiêng 3D theo chuột
// - trái tim lấp lánh bay theo con trỏ
// - nút lên đầu trang
function MotionLayer() {
    const location = useLocation()
    const isAdmin = location.pathname.startsWith('/admin')
    const [showTop, setShowTop] = useState(false)

    // Cuộn hiện dần
    useEffect(() => {
        if (isAdmin || reduceMotion() || !('IntersectionObserver' in window)) return
        const io = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    e.target.classList.add('lo-in')
                    io.unobserve(e.target)
                }
            })
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

        // Đánh dấu theo từng lần chạy (không dùng data-attribute): khi đổi trang, observer cũ
        // có thể đã đánh dấu phần tử của trang mới rồi bị huỷ => phần tử kẹt ở trạng thái ẩn.
        const seen = new WeakSet()
        const scan = () => {
            document.querySelectorAll(REVEAL_SELECTOR).forEach(el => {
                if (seen.has(el) || el.classList.contains('lo-in')) return
                seen.add(el)
                const siblings = el.parentElement ? Array.from(el.parentElement.children) : []
                const idx = Math.max(0, siblings.indexOf(el))
                el.style.setProperty('--lo-delay', `${Math.min(idx, 6) * 90}ms`)
                el.classList.add('lo-reveal')
                io.observe(el)
            })
        }
        scan()
        // Dữ liệu tải từ API về sau => quét lại khi DOM thay đổi
        const mo = new MutationObserver(() => scan())
        mo.observe(document.body, { childList: true, subtree: true })
        return () => { io.disconnect(); mo.disconnect() }
    }, [location.pathname, isAdmin])

    // Thẻ sản phẩm nghiêng 3D
    useEffect(() => {
        if (isAdmin || reduceMotion()) return
        const onMove = (e) => {
            const card = e.target.closest && e.target.closest('.single-product')
            if (!card) return
            const r = card.getBoundingClientRect()
            const x = (e.clientX - r.left) / r.width - 0.5
            const y = (e.clientY - r.top) / r.height - 0.5
            card.style.setProperty('--lo-rx', `${(-y * 8).toFixed(2)}deg`)
            card.style.setProperty('--lo-ry', `${(x * 10).toFixed(2)}deg`)
        }
        const onLeave = (e) => {
            const card = e.target.closest && e.target.closest('.single-product')
            if (card && !card.contains(e.relatedTarget)) {
                card.style.setProperty('--lo-rx', '0deg')
                card.style.setProperty('--lo-ry', '0deg')
            }
        }
        document.addEventListener('mousemove', onMove)
        document.addEventListener('mouseout', onLeave)
        return () => {
            document.removeEventListener('mousemove', onMove)
            document.removeEventListener('mouseout', onLeave)
        }
    }, [isAdmin])

    // Trái tim / sao lấp lánh theo con trỏ (chỉ máy có chuột)
    useEffect(() => {
        if (isAdmin || reduceMotion() || !window.matchMedia('(pointer: fine)').matches) return
        let last = 0
        const glyphs = ['♡', '✦', '✿', '♥', '✧']
        const onMove = (e) => {
            const now = performance.now()
            if (now - last < 70) return
            last = now
            const s = document.createElement('span')
            s.className = 'lo-spark'
            s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)]
            s.style.left = `${e.clientX}px`
            s.style.top = `${e.clientY}px`
            s.style.setProperty('--lo-dx', `${Math.round(Math.random() * 30 - 15)}px`)
            document.body.appendChild(s)
            setTimeout(() => s.remove(), 900)
        }
        window.addEventListener('mousemove', onMove)
        return () => window.removeEventListener('mousemove', onMove)
    }, [isAdmin])

    // Nút lên đầu trang
    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 600)
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])

    if (isAdmin) return null
    return (
        <button type="button" aria-label="Lên đầu trang"
            className={'lo-to-top' + (showTop ? ' show' : '')}
            onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' })}>
            <span aria-hidden="true">♡</span>
            <small>Top</small>
        </button>
    )
}

export default MotionLayer;
