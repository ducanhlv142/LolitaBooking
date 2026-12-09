import React, { useEffect, useState } from 'react';


import './HomeBanner.scss';
import Mascot from '../Lolita/Mascot';
import { Link } from 'react-router-dom';
function HomeBanner(props) {


    return (

        <section className="home_banner_area mb-40" >
            {/* class home_banner_area trong file style.css chứa background banner  */}
            <div className="box-banner" style={{ backgroundImage: `url(${props.image})`,backgroundPosition:'center' }}>
                <Mascot className="lo-mascot" />
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content row">
                            <div className="col-lg-12">
                                <p className="sub text-uppercase">{props.name}</p>
                                <h3>Hoá thân thành <span>nàng công chúa</span><br />bước ra từ manga ♡</h3>
                                <h4>Váy lolita, cosplay xinh xỉu — mua hoặc thuê theo ngày, giặt sấy thơm tho, tư vấn size tận tình.</h4>
                                <div className="lo-banner-actions">
                                    <Link className="main_btn" to={"/shop"}>Khám phá bộ sưu tập</Link>
                                    <Link className="lo-btn-ghost" to={"/rules"}>Nội quy cho thuê</Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

        </section>




    );

}

export default HomeBanner;