const BOOKING_FLOW = ["Requested", "Confirmed", "Stitching", "Trial", "Ready", "Delivered"];
const BOOKING_TERMINAL = ["Delivered", "Declined", "Cancelled"];
const CATEGORIES = ["Men", "Women", "Kids", "Unisex"];
const PLATFORM_FEE = () => Number(process.env.PLATFORM_FEE_PERCENT || 8) / 100;

module.exports = { BOOKING_FLOW, BOOKING_TERMINAL, CATEGORIES, PLATFORM_FEE };
