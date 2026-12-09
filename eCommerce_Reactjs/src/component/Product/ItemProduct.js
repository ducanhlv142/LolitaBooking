import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { addItemCartStart } from '../../action/ShopCartAction';
import CommonUtils from '../../utils/CommonUtils';
import './ItemProduct.scss';
// độ phân giải ảnh có thể làm vỡ layout
function ItemProduct(props) {
    const detail = props.detail || {}
    const rentable = (detail.rentEnabled === true || detail.rentEnabled === 1) && Number(detail.rentPricePerDay) > 0
    const rentOnly = rentable && (detail.saleEnabled === false || detail.saleEnabled === 0)
    return (
        <div className={props.type}>
            <div style={{ cursor: 'pointer' }} className="single-product">
                <Link to={`/detail-product/${props.id}`}>
                    <div style={{ width: props.width, height: props.height }} className="product-img">
                        {rentable && <span className="lo-rent-badge">{rentOnly ? 'Chỉ cho thuê' : 'Mua & thuê'}</span>}
                        <img className="img-fluid w-100" src={props.img} alt="" />
                        <div className="p_icon">
                            <a >
                                <i className="ti-eye" />
                            </a>
                            <a >
                                <i className="ti-shopping-cart" />
                            </a>
                        </div>
                    </div>
                    <div style={{ width: props.width, height: '99px' }} className="product-btm">
                        <a className="d-block">
                            <h4 >{props.name}</h4>
                        </a>
                        {!rentOnly &&
                            <div className="mt-3">
                                <span className="mr-4">{CommonUtils.formatter.format(props.discountPrice)}</span>
                                <del>{CommonUtils.formatter.format(props.price)}</del>
                            </div>}
                        {rentable &&
                            <div className={rentOnly ? 'mt-3 lo-rent-price' : 'lo-rent-price'}>
                                Thuê {CommonUtils.formatter.format(detail.rentPricePerDay)}<small>/ngày</small>
                            </div>}
                    </div>
                </Link>

            </div>
        </div>
    );
}

export default ItemProduct;