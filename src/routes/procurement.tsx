export default ProcurementPage;
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  CalendarDays,
  Clock,
  Wheat,
} from "lucide-react";

export const Route = createFileRoute("/procurement")({
  component: ProcurementPage,
});

function ProcurementPage() {
  const { t, lang } = useI18n();
  console.log("Selected language:", lang);
console.log("Wheat translation:", t("procurement.wheat"));
console.log("Madurai translation:", t("procurement.madurai"));
console.log("Rice translation:", t("procurement.rice"));
console.log("Tomato translation:", t("procurement.tomato"));
console.log("Cotton translation:", t("procurement.cotton"));
console.log("Groundnut translation:", t("procurement.groundnut"));

  const getTranslatedStatus = (status: string) => {
  const statusTranslations: Record<string, string> = {
    Scheduled: t("procurement.scheduled"),
    Waiting: t("procurement.waiting"),
    "Produce Submitted": t("procurement.produceSubmitted"),
    "Quality Verified": t("procurement.qualityVerified"),
    Accepted: t("procurement.accepted"),
    Rejected: t("procurement.rejected"),
    "Payment Pending": t("procurement.paymentPending"),
    "Payment Completed": t("procurement.paymentCompleted"),
  };

  return statusTranslations[status] ?? status;
};
const getTranslatedCentre = (centreName: string) => {
  if (centreName.trim().toLowerCase() === "madurai") {
    return t("procurement.madurai");
  }

  return centreName;
};

const getTranslatedCrop = (cropName: string) => {
 
  const key = cropName.trim().toLowerCase();

  const cropKeys: Record<string, string> = {
    wheat: "procurement.wheat",
    rice: "procurement.rice",
    tomato: "procurement.tomato",
    cotton: "procurement.cotton",
    groundnut: "procurement.groundnut",
    maize: "procurement.maize",
  };

  const translationKey = cropKeys[key];

  return translationKey
    ? t(translationKey as any)
    : cropName;
};

 

  const [crop, setCrop] = useState("Wheat");
  const [quantity, setQuantity] = useState("");
  const [location, setLocation] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [bookingId, setBookingId] = useState("");

  const previousQueuePosition = useRef<number | null>(null);

  const [procurementStatus, setProcurementStatus] =
    useState("Scheduled");

  const [queuePosition, setQueuePosition] = useState(5);
  const [farmersAhead, setFarmersAhead] = useState(4);
  const [estimatedWaitTime, setEstimatedWaitTime] =
    useState("2 hours");

  const procurementSteps = [
    "Scheduled",
    "Waiting",
    "Produce Submitted",
    "Quality Verified",
    "Accepted",
    "Payment Pending",
    "Payment Completed",
  ];

  const [bookingLoaded, setBookingLoaded] = useState(false);
  const [bookingHistory, setBookingHistory] = useState<any[]>([]);
  const [searchBooking, setSearchBooking] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [expandedBooking, setExpandedBooking] =
    useState<string | null>(null);

  const uniqueBookings = Array.from(
    new Map(
      bookingHistory.map((booking) => [
        booking.bookingId,
        booking,
      ])
    ).values()
  );

  const currentQueue = uniqueBookings
    .filter(
      (booking) =>
        booking.location === location &&
        booking.scheduledDate === scheduledDate &&
        !["Rejected", "Payment Completed"].includes(
          booking.procurementStatus
        )
    )
    .sort(
      (a, b) =>
        new Date(a.createdAt || 0).getTime() -
        new Date(b.createdAt || 0).getTime()
    );

  const selectedBooking = bookingHistory.find(
    (booking) => booking.bookingId === bookingId
  );

  const automaticQueuePosition =
    selectedBooking?.queuePosition ?? 0;

  const automaticFarmersAhead =
    selectedBooking?.farmersAhead ?? 0;

  const automaticWaitTime =
    selectedBooking?.estimatedWaitTime ??
    t("procurement.notAssigned");

  useEffect(() => {
    if (
      procurementStatus !== "Waiting" ||
      automaticQueuePosition <= 0
    ) {
      previousQueuePosition.current = null;
      return;
    }

    if (previousQueuePosition.current === null) {
      previousQueuePosition.current = automaticQueuePosition;
      return;
    }

    if (
      previousQueuePosition.current !== automaticQueuePosition
    ) {
      setStatusMessage(t("procurement.queueUpdated"));

      previousQueuePosition.current = automaticQueuePosition;

      setTimeout(() => {
        setStatusMessage("");
      }, 4000);
    }
  }, [automaticQueuePosition, procurementStatus]);

  const loadBookingsFromSupabase = async () => {
    const { data, error } = await supabase
      .from("procurement_bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading bookings:", error);
      return;
    }

    const formattedBookings = (data || []).map(
      (booking: any) => ({
        bookingId: booking.booking_id,
        crop: booking.crop,
        quantity: booking.quantity,
        location: booking.centre,
        scheduledDate: booking.scheduled_date,
        procurementStatus: booking.status,
        createdAt: booking.created_at,
        queuePosition: booking.queue_position,
        farmersAhead: booking.farmers_ahead,
        estimatedWaitTime: booking.estimated_wait_time,
      })
    );

    setBookingHistory(formattedBookings);

    const currentBooking = formattedBookings.find(
      (booking) => booking.bookingId === bookingId
    );

    if (currentBooking) {
      setProcurementStatus(currentBooking.procurementStatus);
    }
  };

  const loadQueueFromSupabase = async () => {
    const { data, error } = await supabase
      .from("procurement_queue")
      .select("*")
      .order("id", { ascending: true })
      .limit(1);

    if (error) {
      console.error("Error loading queue:", error);
      return;
    }

    if (data && data.length > 0) {
      setQueuePosition(data[0].queue_position);
      setFarmersAhead(data[0].farmers_ahead);
      setEstimatedWaitTime(data[0].estimated_wait_time);
    }
  };

  const allBookings =
    bookingId && submitted
      ? [
          ...bookingHistory.filter(
            (booking) => booking.bookingId !== bookingId
          ),
          {
            bookingId,
            crop,
            quantity,
            location,
            scheduledDate,
            procurementStatus,
          },
        ]
      : bookingHistory;

  const totalBookings = allBookings.length;

  const acceptedBookings = allBookings.filter(
    (booking) =>
      ["Accepted", "Payment Pending", "Payment Completed"].includes(
        booking.procurementStatus
      )
  ).length;

  const rejectedBookings = allBookings.filter(
    (booking) => booking.procurementStatus === "Rejected"
  ).length;

  const waitingBookings = allBookings.filter(
    (booking) => booking.procurementStatus === "Waiting"
  ).length;

  const completedPayments = allBookings.filter(
    (booking) =>
      booking.procurementStatus === "Payment Completed"
  ).length;

  useEffect(() => {
    loadBookingsFromSupabase();
    loadQueueFromSupabase();
  }, []);

  useEffect(() => {
    try {
      const savedBooking = localStorage.getItem(
        "gramSahayProcurement"
      );

      if (savedBooking) {
        const booking = JSON.parse(savedBooking);

        setCrop(booking.crop ?? "Wheat");
        setQuantity(booking.quantity ?? "");
        setLocation(booking.location ?? "");
        setScheduledDate(booking.scheduledDate ?? "");
        setBookingId(booking.bookingId ?? "");

        setProcurementStatus(
          booking.procurementStatus ?? "Scheduled"
        );

        setSubmitted(true);
      }
    } catch {
      localStorage.removeItem("gramSahayProcurement");
    } finally {
      setBookingLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!bookingId || bookingHistory.length === 0) {
      return;
    }

    const currentBooking = bookingHistory.find(
      (booking) => booking.bookingId === bookingId
    );

    if (currentBooking) {
      setProcurementStatus(currentBooking.procurementStatus);
    }
  }, [bookingId, bookingHistory]);

  useEffect(() => {
    if (!bookingLoaded || !submitted) {
      return;
    }

    const booking = {
      crop,
      quantity,
      location,
      scheduledDate,
      bookingId,
      procurementStatus,
    };

    localStorage.setItem(
      "gramSahayProcurement",
      JSON.stringify(booking)
    );
  }, [
    bookingLoaded,
    crop,
    quantity,
    location,
    scheduledDate,
    bookingId,
    procurementStatus,
    submitted,
    queuePosition,
    farmersAhead,
    estimatedWaitTime,
  ]);

  function handleNewBooking() {
    const currentBooking = {
      crop,
      quantity,
      location,
      scheduledDate,
      bookingId,
      procurementStatus,
    };

    const updatedHistory = [
      currentBooking,
      ...bookingHistory,
    ];

    setBookingHistory(updatedHistory);

    localStorage.setItem(
      "gramSahayBookingHistory",
      JSON.stringify(updatedHistory)
    );

    localStorage.removeItem("gramSahayProcurement");

    setCrop("Wheat");
    setQuantity("");
    setLocation("");
    setScheduledDate("");
    setBookingId("");
    setProcurementStatus("Scheduled");
    setSubmitted(false);
  }

  async function handleDeleteBooking(
    deletedBookingId: string
  ) {
    if (
      !window.confirm(t("procurement.deleteConfirmation"))
    ) {
      return;
    }

    const { error } = await supabase
      .from("procurement_bookings")
      .delete()
      .eq("booking_id", deletedBookingId);

    if (error) {
      console.error("Supabase delete error:", error);
      alert(t("procurement.bookingError"));
      return;
    }

    const updatedHistory = bookingHistory.filter(
      (booking: any) =>
        booking.bookingId !== deletedBookingId
    );

    setBookingHistory(updatedHistory);

    localStorage.setItem(
      "gramSahayBookingHistory",
      JSON.stringify(updatedHistory)
    );

    if (deletedBookingId === bookingId) {
      localStorage.removeItem("gramSahayProcurement");
      setBookingId("");
      setSubmitted(false);
      setProcurementStatus("Scheduled");
    }

    setExpandedBooking(null);
  }

  function handleSelectBooking(booking: any) {
    setBookingId(booking.bookingId);
    setCrop(booking.crop);
    setQuantity(String(booking.quantity));
    setLocation(booking.location);
    setScheduledDate(booking.scheduledDate);
    setProcurementStatus(booking.procurementStatus);
    setSubmitted(true);
    setExpandedBooking(booking.bookingId);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!crop || !quantity || !location || !scheduledDate) {
      alert(t("procurement.requiredFields"));
      return;
    }

    if (Number(quantity) <= 0 || !Number.isFinite(Number(quantity))) {
      alert(t("procurement.invalidQuantity"));
      return;
    }

    if (new Date(scheduledDate) < new Date(new Date().toDateString())) {
      alert(t("procurement.invalidDate"));
      return;
    }

    const newBookingId = `GS-${Date.now()
      .toString()
      .slice(-6)}`;

    const bookingData = {
      booking_id: newBookingId,
      crop: crop,
      quantity: Number(quantity),
      centre: location,
      scheduled_date: scheduledDate,
      status: "Scheduled",
      queue_position: queuePosition,
      farmers_ahead: farmersAhead,
      estimated_wait_time: estimatedWaitTime,
    };

    const { error } = await supabase
      .from("procurement_bookings")
      .insert([bookingData]);

    if (error) {
      console.error("Booking save error:", error);
      alert(t("procurement.bookingError"));
      return;
    }

    const newBooking = {
      bookingId: newBookingId,
      crop,
      quantity,
      location,
      scheduledDate,
      procurementStatus: "Scheduled",
      queuePosition,
      farmersAhead,
      estimatedWaitTime,
      createdAt: new Date().toISOString(),
    };

    const updatedHistory = [
      newBooking,
      ...bookingHistory,
    ];

    setBookingHistory(updatedHistory);

    localStorage.setItem(
      "gramSahayBookingHistory",
      JSON.stringify(updatedHistory)
    );

    setBookingId(newBookingId);
    setProcurementStatus("Scheduled");
    setSubmitted(true);
    setStatusMessage(t("procurement.bookingSuccess"));

    localStorage.setItem(
      "gramSahayProcurement",
      JSON.stringify({
        crop,
        quantity,
        location,
        scheduledDate,
        bookingId: newBookingId,
        procurementStatus: "Scheduled",
      })
    );
  }

  async function handleStatusChange(newStatus: string) {
    if (!bookingId) return;

    const { error } = await supabase
      .from("procurement_bookings")
      .update({ status: newStatus })
      .eq("booking_id", bookingId);

    if (error) {
      console.error("Status update error:", error);
      alert(t("procurement.bookingError"));
      return;
    }

    setProcurementStatus(newStatus);

    const updatedHistory = bookingHistory.map(
      (booking: any) =>
        booking.bookingId === bookingId
          ? {
              ...booking,
              procurementStatus: newStatus,
            }
          : booking
    );

    setBookingHistory(updatedHistory);

    localStorage.setItem(
      "gramSahayBookingHistory",
      JSON.stringify(updatedHistory)
    );

    localStorage.setItem(
      "gramSahayProcurement",
      JSON.stringify({
        crop,
        quantity,
        location,
        scheduledDate,
        bookingId,
        procurementStatus: newStatus,
      })
    );

    setStatusMessage(t("procurement.statusUpdated"));
  }

  function exportBookingHistory() {
    if (uniqueBookings.length === 0) {
      alert(t("procurement.noBookings"));
      return;
    }

    const headers = [
      t("procurement.bookingId"),
      t("procurement.crop"),
      t("procurement.quantityLabel"),
      t("procurement.procurementCentre"),
      t("procurement.date"),
      t("procurement.currentStatus"),
    ];

    const rows = uniqueBookings.map((booking: any) => [
      booking.bookingId,
      booking.crop,
      booking.quantity,
      booking.location,
      booking.scheduledDate,
      getTranslatedStatus(booking.procurementStatus),
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "GramSahay_Procurement_History.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function getStatusClass(status: string) {
    switch (status) {
      case "Accepted":
      case "Payment Completed":
        return "bg-green-100 text-green-700";

      case "Rejected":
        return "bg-red-100 text-red-700";

      case "Waiting":
      case "Payment Pending":
        return "bg-yellow-100 text-yellow-700";

      case "Quality Verified":
      case "Produce Submitted":
        return "bg-blue-100 text-blue-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  const filteredBookings = uniqueBookings.filter(
    (booking: any) => {
      const matchesSearch =
        booking.bookingId
          ?.toLowerCase()
          .includes(searchBooking.toLowerCase()) ||
        booking.crop
          ?.toLowerCase()
          .includes(searchBooking.toLowerCase()) ||
        booking.location
          ?.toLowerCase()
          .includes(searchBooking.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        booking.procurementStatus === statusFilter;

      return matchesSearch && matchesStatus;
    }
  );

  const paymentStatus =
    procurementStatus === "Rejected"
      ? t("procurement.notApplicable")
      : procurementStatus === "Payment Completed"
        ? t("procurement.completed")
        : procurementStatus === "Payment Pending" ||
            procurementStatus === "Accepted"
          ? t("procurement.pending")
          : t("procurement.notInitiated");

  const paymentMessage =
    procurementStatus === "Rejected"
      ? t("procurement.rejectedMessage")
      : procurementStatus === "Payment Completed"
        ? t("procurement.completed")
        : procurementStatus === "Payment Pending" ||
            procurementStatus === "Accepted"
          ? t("procurement.pending")
          : t("procurement.notInitiated");

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-8">

        {/* Page Header */}
        <div>
          <p className="text-sm font-semibold text-green-700">
            {t("procurement.eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {t("procurement.title")}
          </h1>
          <p className="mt-2 text-gray-600">
            {t("procurement.description")}
          </p>
        </div>

        {/* Booking Form */}
        {!submitted && (
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <Wheat className="text-green-700" size={28} />
              <div>
                <h2 className="text-xl font-bold">
                  {t("procurement.bookingTitle")}
                </h2>
                <p className="text-sm text-gray-500">
                  {t("procurement.bookingDescription")}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">
                    {t("procurement.crop")}
                  </label>
                  <select
                    value={crop}
                    onChange={(e) => setCrop(e.target.value)}
                    className="w-full rounded-lg border p-3"
                  >
                    {["Wheat", "Rice", "Tomato", "Cotton", "Groundnut", "Maize"].map((item) => (
                     <option key={item} value={item}>
  {getTranslatedCrop(item)}
</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    {t("procurement.quantity")}
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder={t("procurement.quantityPlaceholder")}
                    className="w-full rounded-lg border p-3"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    {t("procurement.centre")}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t("procurement.selectCentre")}
                    className="w-full rounded-lg border p-3"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    {t("procurement.submissionDate")}
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-lg border p-3"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
              >
                {t("procurement.scheduleBooking")}
              </button>
            </form>
          </section>
        )}

        {/* Booking Success */}
        {submitted && (
          <section className="rounded-xl border border-green-200 bg-green-50 p-6">
            <h2 className="text-xl font-bold text-green-800">
              {t("procurement.bookingSuccess")}
            </h2>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <p>
                <strong>{t("procurement.bookingId")}:</strong>{" "}
                {bookingId}
              </p>
              <p>
                <strong>{t("procurement.currentStatus")}:</strong>{" "}
                {getTranslatedStatus(procurementStatus)}
              </p>
              <p>
                <strong>{t("procurement.cropName")}:</strong>{" "}
                {getTranslatedCrop(crop)}
              </p>
              <p>
                <strong>{t("procurement.quantityLabel")}:</strong>{" "}
                {quantity}
              </p>
              <p>
                <strong>{t("procurement.procurementCentre")}:</strong>{" "}
                {getTranslatedCentre(location)}
              </p>
              <p>
                <strong>{t("procurement.date")}:</strong>{" "}
                {scheduledDate}
              </p>
            </div>

            <button
              onClick={handleNewBooking}
              className="mt-5 rounded-lg bg-green-700 px-5 py-2 font-medium text-white"
            >
              {t("procurement.createNewBooking")}
            </button>
          </section>
        )}

        {/* Queue Management */}
        {submitted && (
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              {t("procurement.queueTitle")}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {t("procurement.queueDescription")}
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-lg bg-green-50 p-4">
                <p className="text-sm text-gray-600">
                  {t("procurement.queuePosition")}
                </p>
                <p className="mt-2 text-2xl font-bold text-green-800">
                  {automaticQueuePosition || t("procurement.notAssigned")}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-4">
                <p className="text-sm text-gray-600">
                  {t("procurement.farmersAhead")}
                </p>
                <p className="mt-2 text-2xl font-bold text-blue-800">
                  {automaticFarmersAhead}
                </p>
              </div>

              <div className="rounded-lg bg-yellow-50 p-4">
                <p className="text-sm text-gray-600">
                  {t("procurement.estimatedWait")}
                </p>
                <p className="mt-2 text-2xl font-bold text-yellow-800">
                 {automaticWaitTime === "Not assigned yet"
  ? t("procurement.notAssigned")
  : `${automaticWaitTime} minutes`}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-lg border p-4">
              <h3 className="font-semibold">
                {t("procurement.progressTitle")}
              </h3>

              <div className="mt-4 space-y-3">
                {procurementSteps.map((step, index) => {
                  const currentIndex =
                    procurementSteps.indexOf(procurementStatus);

                  const isComplete =
  currentIndex >= index;

const isCurrent =
  currentIndex === index;

                  return (
                    <div key={step} className="flex items-center gap-3">
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                          isComplete
                            ? "bg-green-600 text-white"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                       {isComplete ? "✓" : index + 1}
                      </div>

                      <span
                        className={
                          isCurrent
  ? "font-bold text-green-800"
  : isComplete
    ? "font-semibold text-green-700"
    : "text-gray-400"
                        }
                      >
                        {getTranslatedStatus(step)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-2 block font-semibold">
                {t("procurement.currentStatus")}
              </label>

              <select
                value={procurementStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full rounded-lg border p-3"
              >
                {[
                  "Scheduled",
                  "Waiting",
                  "Produce Submitted",
                  "Quality Verified",
                  "Accepted",
                  "Rejected",
                  "Payment Pending",
                  "Payment Completed",
                ].map((status) => (
                  <option key={status} value={status}>
                    {getTranslatedStatus(status)}
                  </option>
                ))}
              </select>
            </div>

            {statusMessage && (
              <p className="mt-4 rounded-lg bg-green-50 p-3 text-green-800">
                {statusMessage}
              </p>
            )}

            {procurementStatus === "Rejected" && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">
                {t("procurement.rejectedMessage")}
              </p>
            )}
          </section>
        )}

        {/* Payment Tracking */}
        {submitted && (
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              {t("procurement.paymentStatus")}
            </h2>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-600">
                  {t("procurement.currentStatus")}
                </p>
                <p className="mt-2 font-bold">
                  {getTranslatedStatus(procurementStatus)}
                </p>
              </div>

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-600">
                  {t("procurement.paymentStatus")}
                </p>
                <p className="mt-2 font-bold">
                  {paymentStatus}
                </p>
              </div>
            </div>

            {procurementStatus === "Payment Completed" && (
              <div className="mt-5 rounded-lg bg-green-50 p-4 text-green-800">
                {t("procurement.completed")}
              </div>
            )}
          </section>
        )}

        {/* Procurement Summary */}
        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">
            {t("procurement.details")}
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-5">
            {[
              [t("procurement.totalBookings"), totalBookings],
              [t("procurement.acceptedBookings"), acceptedBookings],
              [t("procurement.pending"), waitingBookings],
              [t("procurement.rejected"), rejectedBookings],
              [t("procurement.completedPayments"), completedPayments],
            ].map(([label, value], index) => (
              <div
                key={index}
                className="rounded-lg bg-gray-50 p-4"
              >
                <p className="text-sm text-gray-600">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Booking History */}
        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">
            {t("procurement.historyTitle")}
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {t("procurement.historyDescription")}
          </p>

          <div className="mt-5 flex flex-col gap-3 md:flex-row">
            <input
              type="text"
              value={searchBooking}
              onChange={(e) => setSearchBooking(e.target.value)}
              placeholder={t("procurement.searchPlaceholder")}
              className="flex-1 rounded-lg border p-3"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border p-3"
            >
              <option value="All">
  {t("procurement.allStatuses")}
</option>
              {procurementSteps.map((status) => (
                <option key={status} value={status}>
                  {getTranslatedStatus(status)}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setSearchBooking("");
                setStatusFilter("All");
              }}
              className="rounded-lg border px-4 py-2"
            >
              {t("procurement.clearSearch")}
            </button>

            <button
              onClick={exportBookingHistory}
              className="rounded-lg bg-green-700 px-4 py-2 text-white"
            >
              {t("procurement.exportHistory")}
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {filteredBookings.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-6 text-center text-gray-500">
                {uniqueBookings.length === 0
                  ? t("procurement.noBookings")
                  : t("procurement.noSearchResults")}
              </p>
            ) : (
              filteredBookings.map((booking: any) => (
                <div
                  key={booking.bookingId}
                  className="rounded-lg border p-4"
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div>
                      <p className="font-bold">
                        {t("procurement.bookingId")}:{" "}
                        {booking.bookingId}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {getTranslatedCrop(booking.crop)} · {booking.quantity} ·{" "}
{getTranslatedCentre(booking.location)}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {booking.scheduledDate}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-medium ${getStatusClass(
                          booking.procurementStatus
                        )}`}
                      >
                        {getTranslatedStatus(
                          booking.procurementStatus
                        )}
                      </span>

                      <button
                        onClick={() =>
                          setExpandedBooking(
                            expandedBooking === booking.bookingId
                              ? null
                              : booking.bookingId
                          )
                        }
                        className="rounded-lg border px-3 py-2 text-sm"
                      >
                        {expandedBooking === booking.bookingId
                          ? t("procurement.hideDetails")
                          : t("procurement.viewDetails")}
                      </button>

                      <button
                        onClick={() =>
                          handleDeleteBooking(booking.bookingId)
                        }
                        className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                      >
                        {t("procurement.deleteBooking")}
                      </button>
                    </div>
                  </div>

                  {expandedBooking === booking.bookingId && (
                    <div className="mt-4 grid gap-3 border-t pt-4 md:grid-cols-2">
                      <p>
                        <strong>{t("procurement.cropName")}:</strong>{" "}
                        {getTranslatedCrop(booking.crop)}
                      </p>
                      <p>
                        <strong>{t("procurement.quantityLabel")}:</strong>{" "}
                        {booking.quantity}
                      </p>
                      <p>
                        <strong>{t("procurement.procurementCentre")}:</strong>{" "}
{getTranslatedCentre(booking.location)}
                      </p>
                      <p>
                        <strong>{t("procurement.date")}:</strong>{" "}
                        {booking.scheduledDate}
                      </p>
                      <p>
                        <strong>{t("procurement.currentStatus")}:</strong>{" "}
                        {getTranslatedStatus(booking.procurementStatus)}
                      </p>
                      <p>
                        <strong>{t("procurement.paymentStatus")}:</strong>{" "}
                        {booking.procurementStatus === "Rejected"
                          ? t("procurement.notApplicable")
                          : booking.procurementStatus === "Payment Completed"
                            ? t("procurement.completed")
                            : booking.procurementStatus === "Payment Pending" ||
                                booking.procurementStatus === "Accepted"
                              ? t("procurement.pending")
                              : t("procurement.notInitiated")}
                      </p>

                      <button
                        onClick={() => handleSelectBooking(booking)}
                        className="rounded-lg bg-green-700 px-4 py-2 text-white md:col-span-2"
                      >
                        {t("procurement.viewDetails")}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
