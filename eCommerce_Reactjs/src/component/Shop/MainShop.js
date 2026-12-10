import React, { useState, useEffect, useRef } from 'react';
import ItemProduct from '../Product/ItemProduct';
import { getAllProductUser } from '../../services/userService';
import { PAGINATION } from '../../utils/constant';
import ReactPaginate from 'react-paginate';
import FormSearch from '../Search/FormSearch';
function MainShop(props) {

    const [dataProduct, setdataProduct] = useState([])
    const [count, setCount] = useState('')
    const [numberPage, setnumberPage] = useState('')
    const [limitPage, setlimitPage] = useState(PAGINATION.pagerow)
    const [sortPrice, setsortPrice] = useState('')
    const [sortName, setsortName] = useState('')
    const [offset, setoffset] = useState(0)
    const [categoryId, setcategoryId] = useState('')
    const [brandId, setbrandId] = useState('')
    const [keyword, setkeyword] = useState('')
    // Hình thức: '' tất cả | 'sale' mua | 'rent' thuê. Đọc từ ?mode= để link "Thuê váy" mở sẵn bộ lọc
    const initialMode = (() => {
        const m = new URLSearchParams(window.location.search).get('mode')
        return m === 'rent' || m === 'sale' ? m : ''
    })()
    const modeRef = useRef(initialMode)
    const [mode, setMode] = useState(initialMode)
    useEffect(() => {

      
         loadProduct(limitPage, sortName, sortPrice, offset, categoryId,keyword)
    
    }, [])
    useEffect(() => {
        setcategoryId(props.categoryId)
        setbrandId(props.brandId)
        let fetchCategory = async () => {

            let arrData = await getAllProductUser({

                sortPrice: sortPrice,
                sortName: sortName,
                limit: limitPage,
                offset: offset,
                categoryId: props.categoryId,
                brandId: props.brandId,
                 keyword:keyword,
                mode: modeRef.current
            })
            if (arrData && arrData.errCode === 0) {
                setdataProduct(arrData.data)
                setCount(Math.ceil(arrData.count / limitPage))
            }
        }
        fetchCategory()

    }, [props.categoryId, props.brandId])


    let loadProduct = async (limitPage, sortName, sortPrice, offset, categoryId,keyword) => {
        let arrData = await getAllProductUser({

            sortPrice: sortPrice,
            sortName: sortName,
            limit: limitPage,
            offset: offset,
            categoryId: categoryId,
            brandId: brandId,
            keyword:keyword,
            mode: modeRef.current
        })
        if (arrData && arrData.errCode === 0) {
            setdataProduct(arrData.data)
            setCount(Math.ceil(arrData.count / limitPage))
        }
    }
    let handleSelectLimitPage = async (event) => {

         setlimitPage(event.target.value)
         loadProduct(event.target.value, sortName, sortPrice, offset, categoryId,keyword)
    }
    let handleChangePage = async (number) => {
        setnumberPage(number.selected)
        loadProduct(limitPage, sortName, sortPrice, number.selected * limitPage, categoryId,keyword)
        setoffset(number.selected * limitPage)
        props.myRef.current.scrollIntoView()

    }
    let handleSelectSort = async (event) => {
        let value = +event.target.value

        if (value === 1) {
            loadProduct(limitPage, '', '', offset, categoryId,keyword)

        }
        else if (value === 2) {
            loadProduct(limitPage, '', true, offset, categoryId,keyword)
            setsortPrice(true)
            setsortName('')
        }
        else if (value === 3) {
            loadProduct(limitPage, true, '', offset, categoryId,keyword)
            setsortPrice('')
            setsortName(true)
        }
    }
    let handleMode = (m) => {
        modeRef.current = m
        setMode(m)
        setoffset(0)
        setnumberPage(0)
        loadProduct(limitPage, sortName, sortPrice, 0, categoryId, keyword)
    }
    let handleSearch = (keyword) =>{
       
        loadProduct(limitPage, sortName, sortPrice, offset, categoryId,keyword)
        setkeyword(keyword)
    }
    let handleOnchangeSearch = (keyword) =>{
        if(keyword === ''){
            loadProduct(limitPage, sortName, sortPrice, offset, categoryId,keyword)
            setkeyword(keyword)
        }
    }
    return (
        <div className="col-lg-9">
            <div className="product_top_bar">
                <div className="left_dorp">
                    <select style={{ outline: 'none' }} onChange={(event) => handleSelectSort(event)} className="sorting">
                        <option value={1}>Sắp xếp</option>
                        <option value={2}>Theo giá tiền</option>
                        <option value={3}>Theo tên</option>
                    </select>
                    <select style={{ outline: 'none' }} onChange={(event) => handleSelectLimitPage(event)} className="show">
                        <option value={6}>Hiển thị 6</option>
                        <option value={12}>Hiển thị 12</option>
                        <option value={18}>Hiển thị 18</option>
                    </select>
                    <div className="lo-mode-toggle" role="group" aria-label="Lọc theo hình thức">
                        {[['', 'Tất cả'], ['sale', 'Mua'], ['rent', 'Thuê']].map(([m, label]) => (
                            <button key={m || 'all'} type="button" className={mode === m ? 'active' : ''} aria-pressed={mode === m} onClick={() => handleMode(m)}>{label}</button>
                        ))}
                    </div>
                    <div style={{display:'inline-block',marginLeft:'10px',width:'300px'}}>
                    <FormSearch title={"tên tên quần áo"} handleOnchange={handleOnchangeSearch} handleSearch={handleSearch} />
                    </div>
                    
                    
                   
                </div>
                
            </div>
            <div style={{ marginBottom: '10px' }} className="latest_product_inner">
                <div className="row">
                    {dataProduct && dataProduct.length > 0 &&
                        dataProduct.map((item, index) => {
                            return (
                                <ItemProduct detail={item.productDetail && item.productDetail[0]} id={item.id} width={"255px"} height={"254px"} type="col-lg-4 col-md-6" name={item.name} img={item.productDetail[0].productImage[0].image}
                                    discountPrice={item.productDetail[0].discountPrice} price={item.productDetail[0].originalPrice}></ItemProduct>
                            )
                        })
                    }


                </div>
            </div>
            <ReactPaginate
                forcePage={Number(numberPage) || 0}
                previousLabel={'Quay lại'}
                nextLabel={'Tiếp'}
                breakLabel={'...'}
                pageCount={count}
                marginPagesDisplayed={3}
                containerClassName={"pagination justify-content-center"}
                pageClassName={"page-item"}
                pageLinkClassName={"page-link"}
                previousLinkClassName={"page-link"}
                nextClassName={"page-item"}
                nextLinkClassName={"page-link"}
                breakLinkClassName={"page-link"}
                breakClassName={"page-item"}
                activeClassName={"active"}
                onPageChange={handleChangePage}
            />
        </div>
    );
}

export default MainShop;