import axios from "axios";
import _ from "lodash";
require("dotenv").config();

const instance = axios.create({
    baseURL: process.env.REACT_APP_BACKEND_URL,

    //  withCredentials: true
});
if (localStorage.getItem("token")) {
    instance.interceptors.request.use(
        (config) => {
            config.headers.authorization =
                "Bearer " + localStorage.getItem("token").replaceAll('"', "");

            return config;
        },
        (error) => {
            return Promise.reject(error);
        }
    );
}

instance.interceptors.response.use((response) => {
    return response.data;
}, (error) => {
    const res = error && error.response
    const data = res && res.data
    // Token hết hạn / không hợp lệ: xoá phiên đăng nhập cũ và đưa về trang đăng nhập
    if (res && (res.status === 401 || res.status === 403) && data && data.refresh && localStorage.getItem("token")) {
        localStorage.removeItem("token")
        localStorage.removeItem("userData")
        if (!window.location.pathname.startsWith("/login")) window.location.href = "/login"
    }
    // Server trả lỗi có errCode/errMessage (429 quá nhiều lần, 403 không đủ quyền…):
    // trả về như response bình thường để màn hình hiện được thông báo
    if (data && typeof data === "object" && (data.errCode !== undefined || data.errMessage)) {
        return { errCode: data.errCode !== undefined ? data.errCode : res.status, ...data }
    }
    return { errCode: -1, errMessage: "Không kết nối được máy chủ, thử lại sau" }
});

export default instance;
