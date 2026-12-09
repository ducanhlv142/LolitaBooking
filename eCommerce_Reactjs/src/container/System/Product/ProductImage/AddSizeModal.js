import React from 'react';
import { useEffect, useState } from 'react';
import CommonUtils from '../../../../utils/CommonUtils';
import moment from 'moment';
import { toast } from 'react-toastify';
import Lightbox from 'react-image-lightbox';
import 'react-image-lightbox/style.css';
import { useFetchAllcode } from '../../../customize/fetch';
import { Modal, ModalHeader, ModalFooter, ModalBody, Button } from 'reactstrap';
import { getProductDetailSizeByIdService } from '../../../../services/userService';
import {
    BrowserRouter as Router,
    Switch,
    Route,
    Link,
    Redirect,
    useParams
} from "react-router-dom";



const FIT_FIELDS = ['bustMin', 'bustMax', 'waistMin', 'waistMax', 'fitHeightMin', 'fitHeightMax', 'fitWeightMin', 'fitWeightMax']
const FIT_ROWS = [
    { label: 'Vòng ngực (cm)', min: 'bustMin', max: 'bustMax' },
    { label: 'Vòng eo (cm)', min: 'waistMin', max: 'waistMax' },
    { label: 'Chiều cao người mặc (cm)', min: 'fitHeightMin', max: 'fitHeightMax' },
    { label: 'Cân nặng người mặc (kg)', min: 'fitWeightMin', max: 'fitWeightMax' },
]
const AddSizeModal = (props) => {
    const { data: dataSize } = useFetchAllcode('SIZE')
    const [inputValues, setInputValues] = useState({
        sizeId: '', width: '', height: '', isActionUpdate: false, id: '', weight: '', rentQuantity: '',
        // số đo người mặc vừa size này (dùng cho gợi ý size)
        bustMin: '', bustMax: '', waistMin: '', waistMax: '', fitHeightMin: '', fitHeightMax: '', fitWeightMin: '', fitWeightMax: ''
    });
    const handleOnChange = event => {
        const { name, value } = event.target;
        setInputValues({ ...inputValues, [name]: value });

    };
    if (dataSize && dataSize.length > 0 && inputValues.sizeId === '') {

        setInputValues({ ...inputValues, ["sizeId"]: dataSize[0].code })
    }
    useEffect(() => {
        let id = props.productSizeId

        if (id) {
            let fetchDetailProductSize = async () => {
                let res = await getProductDetailSizeByIdService(id)
                if (res && res.errCode === 0) {
                    setInputValues({
                        ...inputValues, ["isActionUpdate"]: true, ["sizeId"]: res.data.sizeId, ["width"]: res.data.width,
                        ["height"]: res.data.height,  ["weight"]: res.data.weight,
                        ["rentQuantity"]: res.data.rentQuantity === null || res.data.rentQuantity === undefined ? '' : res.data.rentQuantity,
                        ...FIT_FIELDS.reduce((o, f) => ({ ...o, [f]: res.data[f] === null || res.data[f] === undefined ? '' : res.data[f] }), {})
                    })

                }
            }
            fetchDetailProductSize()
        }
    }, [props.isOpenModal])
    let handleSaveInfor = () => {
        props.sendDataFromModalSize({
            sizeId: inputValues.sizeId,
         
            width: inputValues.width,
            height: inputValues.height,
            isActionUpdate: inputValues.isActionUpdate,
            id: props.productSizeId,
            weight: inputValues.weight,
            fit: { ...FIT_FIELDS.reduce((o, f) => ({ ...o, [f]: inputValues[f] }), {}), rentQuantity: inputValues.rentQuantity }
        })
        setInputValues({ ...inputValues, ["sizeId"]: '',  ["width"]: '', ["height"]: '', ["weight"]: '', ["rentQuantity"]: '', ["isActionUpdate"]: false, ...FIT_FIELDS.reduce((o, f) => ({ ...o, [f]: '' }), {}) })
    }
    let handleCloseModal = () => {
        props.closeModal()
        setInputValues({ ...inputValues, ["sizeId"]: '', ["width"]: '', ["height"]: '', ["weight"]: '', ["rentQuantity"]: '', ["isActionUpdate"]: false, ...FIT_FIELDS.reduce((o, f) => ({ ...o, [f]: '' }), {}) })

    }
    return (
        <div className="">
            <Modal isOpen={props.isOpenModal} className={'booking-modal-container'}
                size="md" centered
            >
                <div className="modal-header">
                    <h5 className="modal-title">Thêm kích thước chi tiết sản phẩm</h5>
                    <button onClick={handleCloseModal} type="button" className="btn btn-time" aria-label="Close">X</button>
                </div>
                <ModalBody>
                    <div className="row">
                        <div className="col-12 form-group">
                            <label>Kích thước</label>
                            <select value={inputValues.sizeId} name="sizeId" onChange={(event) => handleOnChange(event)} id="inputState" className="form-control">
                                {dataSize && dataSize.length > 0 &&
                                    dataSize.map((item, index) => {
                                        return (
                                            <option key={index} value={item.code}>{item.value}</option>
                                        )
                                    })
                                }
                            </select>
                        </div>
                        <div className="col-12 form-group">
                            <label>Chiều rộng</label>
                            <input value={inputValues.width} name="width" onChange={(event) => handleOnChange(event)} type="text" className="form-control"
                            />
                        </div>
                        <div className="col-12 form-group">
                            <label>Chiều dài</label>
                            <input value={inputValues.height} name="height" onChange={(event) => handleOnChange(event)} type="text" className="form-control"
                            />
                        </div>
                        <div className="col-12 form-group">
                            <label>Khối lượng</label>
                            <input value={inputValues.weight} name="weight" onChange={(event) => handleOnChange(event)} type="text" className="form-control"
                            />
                        </div>
                        <div className="col-12 form-group">
                            <label>Số bộ cho thuê (nếu mẫu này cho thuê)</label>
                            <input value={inputValues.rentQuantity} name="rentQuantity" onChange={(event) => handleOnChange(event)} type="number" min="0" className="form-control" placeholder="0" />
                        </div>
                        <div className="col-12">
                            <hr />
                            <b>Số đo người mặc vừa</b> <small>(để trống nếu không có; dùng cho gợi ý size)</small>
                        </div>
                        {FIT_ROWS.map(row => (
                            <div className="col-12 form-group" key={row.min}>
                                <label>{row.label}: từ / đến</label>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input value={inputValues[row.min]} name={row.min} onChange={(event) => handleOnChange(event)} type="number" min="0" className="form-control" placeholder="từ" />
                                    <input value={inputValues[row.max]} name={row.max} onChange={(event) => handleOnChange(event)} type="number" min="0" className="form-control" placeholder="đến" />
                                </div>
                            </div>
                        ))}
                        
                    </div>
                </ModalBody>
                <ModalFooter>
                    <Button
                        color="primary"
                        onClick={handleSaveInfor}
                    >
                        Lưu thông tin
                    </Button>
                    {' '}
                    <Button onClick={handleCloseModal}>
                        Hủy
                    </Button>
                </ModalFooter>
            </Modal>

        </div >
    )
}
export default AddSizeModal;