import rentalService from '../services/rentalService';

const wrap = (fn) => async (req, res) => {
    try {
        return res.status(200).json(await fn(req));
    } catch (error) {
        console.log(error)
        return res.status(200).json({ errCode: -1, errMessage: 'Error from server' })
    }
}

module.exports = {
    getAvailability: wrap(req => rentalService.getAvailability(req.query)),
    quoteRental: wrap(req => rentalService.quoteRental(req.user.id, req.body)),
    createRental: wrap(req => rentalService.createRental(req.user.id, req.body)),
    createRentalVnpay: wrap(req => rentalService.createRentalVnpay(req)),
    confirmRentalVnpay: wrap(req => rentalService.confirmRentalVnpay(req.user.id, req.body)),
    getMyRentals: wrap(req => rentalService.getMyRentals(req.user.id)),
    cancelMyRental: wrap(req => rentalService.cancelMyRental(req.user.id, req.body)),
    getAllRentals: wrap(req => rentalService.getAllRentals(req.query)),
    updateRentalStatus: wrap(req => rentalService.updateRentalStatus(req.body)),
}
