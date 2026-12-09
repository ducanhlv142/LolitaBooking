import React, { useEffect, useState } from 'react';
import { Link, NavLink, useHistory, useParams,useLocation  } from 'react-router-dom';

import {
    paymentOrderVnpaySuccessService, confirmRentalVnpayService
} from '../../services/userService';
import './OrderHomePage.scss';

import { toast } from 'react-toastify';

import CommonUtils from '../../utils/CommonUtils';
function useQuery() {
    const { search } = useLocation();
  
    return React.useMemo(() => new URLSearchParams(search), [search]);
  }
function VnpayPaymentSuccess(props) {
    let query = useQuery();
    useEffect(() => {
        // Gửi nguyên các tham số vnp_* VNPay trả về để server tự kiểm tra chữ ký, kết quả và số tiền
        let vnpParams = {}
        query.forEach((value, key) => {
            if (key.startsWith('vnp_')) vnpParams[key] = value
        })
        let orderData = JSON.parse(localStorage.getItem("orderData"))
        localStorage.removeItem("orderData")
        if (orderData && orderData.checkoutToken && orderData.kind === 'rental') {
            createRental({ vnpParams, checkoutToken: orderData.checkoutToken })
        } else if (orderData && orderData.checkoutToken) {
            createNewOrder({ vnpParams, checkoutToken: orderData.checkoutToken })
        } else if (vnpParams.vnp_ResponseCode && vnpParams.vnp_ResponseCode !== '00') {
            toast.error("Giao dịch VNPay không thành công hoặc đã bị huỷ")
        }
    }, [])
    let createRental = async (data) => {
        let res = await confirmRentalVnpayService(data)
        if (res && res.errCode == 0) {
            toast.success("Thanh toán đơn thuê thành công")
            const userData = JSON.parse(localStorage.getItem('userData'));
            setTimeout(() => {
                window.location.href = '/user/rental/' + userData.id
            }, 2000)
        } else {
            toast.error(res && res.errMessage ? res.errMessage : 'Thanh toán thất bại')
        }
    }
    let createNewOrder = async (data) =>{
        let res = await paymentOrderVnpaySuccessService(data)
        if(res && res.errCode ==0){
            toast.success("Thanh toán hóa đơn thành công")
            const userData = JSON.parse(localStorage.getItem('userData'));
            setTimeout(()=>{
                window.location.href='/user/order/'+userData.id
            },2000)
        }else{
            toast.error(res && res.errMessage ? res.errMessage : 'Thanh toán thất bại')
        }
    }
    return (

        <>

            <div className="wrap-order">
                <div className="wrap-heading-order">
                    
                    <span>Thanh Toán VNPAY</span>
                </div>
               
                <div className="wrap-order-item">
                    <section className="cart_area">
                        <div className="container">
                            <div className="cart_inner">
                            <div className="col-md-12">
                    <div className="p-3 py-5">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h4 className="text-right">Thông tin thanh toán</h4>
                        </div>
                       
                       
                        
                    </div>
                </div>
                            </div>

                            

                        </div>


                    </section>
                </div>
               
             
            </div>
            <div style={{ width: '100%', height: '100px', backgroundColor: '#f5f5f5' }}></div>
        </>

    );
}

export default VnpayPaymentSuccess;