import React from 'react';
import { NavLink } from 'react-router-dom';

function BrandLogo({ className = '' }) {
    return (
        <NavLink to="/" className={`navbar-brand logo_h lo-logo ${className}`} aria-label="LoliKun - trang chủ">
            <span className="lo-logo-bow" aria-hidden="true" />
            <span className="lo-logo-text">
                <b>LoliKun</b>
                <small>Lolita · Cosplay · Rental</small>
            </span>
        </NavLink>
    );
}

export default BrandLogo;
