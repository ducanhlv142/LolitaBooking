import rentalService from '../services/rentalService';
import rentalReminderService from '../services/rentalReminderService';

// Gửi mail xác nhận sau khi trả kết quả, không làm chậm request
const notifyIfCreated = (data) => {
    if (data && data.errCode === 0 && data.bookingId) {
        setImmediate(() => rentalReminderService.notifyRentalCreated(data.bookingId))
    }
    return data
}

const wrap = (fn) => async (req, res) => {
    try {
        return res.status(200).json(await fn(req));
    } catch (error) {
        console.log(error)
        return res.status(200).json({ errCode: -1, errMessage: 'Error from server' })
    }
}

module.exports = {
    getRentalPolicy: wrap(async () => rentalService.getRentalPolicy()),
    getAvailability: wrap(req => rentalService.getAvailability(req.query)),
    quoteRental: wrap(req => rentalService.quoteRental(req.user.id, req.body)),
    createRental: wrap(async req => notifyIfCreated(await rentalService.createRental(req.user.id, req.body))),
    createRentalVnpay: wrap(req => rentalService.createRentalVnpay(req)),
    confirmRentalVnpay: wrap(async req => notifyIfCreated(await rentalService.confirmRentalVnpay(req.user.id, req.body))),
    getMyRentals: wrap(req => rentalService.getMyRentals(req.user.id)),
    cancelMyRental: wrap(req => rentalService.cancelMyRental(req.user.id, req.body)),
    getAllRentals: wrap(req => rentalService.getAllRentals(req.query)),
    updateRentalStatus: wrap(req => rentalService.updateRentalStatus(req.body)),
    getRentalStats: wrap(req => rentalService.getRentalStats(req.query)),
    markRefunded: wrap(async req => {
        const r = await rentalService.markRefunded(req.body)
        if (r.errCode === 0) setImmediate(() => rentalReminderService.notifyRefunded(r.data.id))
        return r
    }),
}
