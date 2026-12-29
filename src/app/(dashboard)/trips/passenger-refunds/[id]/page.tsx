"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { IoPersonOutline } from "react-icons/io5";
import {
  MapPin,
  Clock,
  User,
  Car,
  ArrowLeft,
  CreditCard,
  Receipt,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Calendar,
  Route,
  Ruler,
  Timer,
} from "lucide-react";
import {
  useGetSinglePassengerRefundQuery,
  useApprovePassengerRefundMutation,
  useDeclinePassengerRefundMutation,
} from "@/redux/services/Slices/tripsApiSlice";
import { formatCurrency } from "@/lib/utils";

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-NG", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const formatDate = (date?: string, time?: string) => {
  if (!date) return "—";
  try {
    const d = new Date(`${date}T${time || "00:00:00"}`);
    if (isNaN(d.getTime())) return `${date} ${time || ""}`.trim();
    return d.toLocaleString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return `${date} ${time || ""}`.trim();
  }
};

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string; icon: React.ReactNode }
> = {
  pending: {
    bg: "#FFF4E6",
    text: "#FFA500",
    label: "Pending",
    icon: <Clock size={14} />,
  },
  approved: {
    bg: "#CCFFCD",
    text: "#00B771",
    label: "Approved",
    icon: <CheckCircle2 size={14} />,
  },
  declined: {
    bg: "#FFE6E6",
    text: "#FF4500",
    label: "Declined",
    icon: <XCircle size={14} />,
  },
};

const StatusBadge = ({ status }: { status?: string }) => {
  const key = (status || "").toLowerCase();
  const style =
    STATUS_STYLES[key] || {
      bg: "#F1F1F1",
      text: "#6B7280",
      label: status || "N/A",
      icon: <AlertCircle size={14} />,
    };
  return (
    <div
      className="flex items-center gap-x-2 py-1 px-3 rounded-full"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {style.icon}
      <span className="font-semibold capitalize text-xs">{style.label}</span>
    </div>
  );
};

const InfoRow = ({
  label,
  value,
  icon,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  mono?: boolean;
}) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-100 last:border-b-0">
    <span className="text-xs text-gray-500 flex items-center gap-x-2 shrink-0">
      {icon}
      {label}
    </span>
    <span
      className={`text-sm font-medium text-gray-800 text-right break-all ${
        mono ? "font-mono text-xs" : ""
      }`}
    >
      {value ?? "—"}
    </span>
  </div>
);

const PassengerRefundDetails = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const {
    data: response,
    isLoading,
    isError,
  } = useGetSinglePassengerRefundQuery(id);

  const [approveRefund, { isLoading: approving }] =
    useApprovePassengerRefundMutation();
  const [declineRefund, { isLoading: declining }] =
    useDeclinePassengerRefundMutation();

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [declineReason, setDeclineReason] = useState("");

  const data = response?.result || response?.data;

  const handleApprove = async () => {
    try {
      await approveRefund({ id, adminNote }).unwrap();
      setShowApproveModal(false);
      setAdminNote("");
      router.push("/trips");
    } catch (err) {
      console.error("Approve failed:", err);
    }
  };

  const handleDecline = async () => {
    if (!declineReason.trim()) return;
    try {
      await declineRefund({ id, reason: declineReason }).unwrap();
      setShowDeclineModal(false);
      setDeclineReason("");
      router.push("/trips");
    } catch (err) {
      console.error("Decline failed:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-48 w-full mb-4" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="bg-white rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-gray-800">
            Failed to load refund details
          </h2>
          <Button className="mt-4" onClick={() => router.push("/trips")}>
            Back to Trips
          </Button>
        </div>
      </div>
    );
  }

  const lat = data.latitude ?? data.reportedLat;
  const lng = data.longitude ?? data.reportedLng;
  const mapEmbed = `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
  const mapLink =
    data.mapUrl || `https://www.google.com/maps?q=${lat},${lng}`;

  const booking = data.booking;
  const trip = data.trip;
  const driver = data.driver;
  const passenger = data.passenger;

  const distanceKm =
    data.distanceFromPickupMeters != null
      ? (Number(data.distanceFromPickupMeters) / 1000).toFixed(2)
      : null;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center gap-x-4 mb-6 flex-wrap">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-full hover:bg-gray-200 transition"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold text-gray-800">
          Passenger Refund Request
        </h1>
        <StatusBadge status={data.status} />
        <span className="text-xs text-gray-400 font-mono ml-auto">
          ID: {data.id}
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* Refund summary */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Receipt size={16} /> Refund summary
            </h2>

            <div className="rounded-lg bg-gradient-to-br from-[#00B771]/10 to-[#00B771]/5 border border-[#00B771]/30 p-4 mb-4">
              <span className="text-xs text-gray-500">Refund amount</span>
              <p className="text-3xl font-bold text-[#00B771] mt-1">
                {formatCurrency(Number(data.amount ?? 0))}
              </p>
            </div>

            <InfoRow
              label="Reason"
              value={data.reason || "—"}
              icon={<AlertCircle size={12} />}
            />
            <InfoRow
              label="Source"
              value={data.source || "—"}
              icon={<Route size={12} />}
            />
            <InfoRow
              label="Payout to"
              value={
                data.payoutableType
                  ? `${data.payoutableType} (${data.payoutableId?.slice(0, 8)}…)`
                  : "—"
              }
              icon={<User size={12} />}
            />
            <InfoRow
              label="Reference"
              value={data.reference || "—"}
              icon={<Receipt size={12} />}
              mono
            />
            <InfoRow
              label="Escrow ID"
              value={data.escrowId || "—"}
              icon={<ShieldCheck size={12} />}
              mono
            />
            <InfoRow
              label="Reported at"
              value={formatDateTime(data.reportedAt || data.createdAt)}
              icon={<Clock size={12} />}
            />
            {data.passengerNote && (
              <InfoRow
                label="Passenger note"
                value={data.passengerNote}
                icon={<User size={12} />}
              />
            )}
          </div>

          {/* Passenger info (reporter) */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <User size={16} /> Passenger (Reporter)
            </h2>
            <div className="flex items-center gap-x-4">
              <Avatar className="h-14 w-14">
                <AvatarImage
                  src={passenger?.profileImage || passenger?.user?.profileImage}
                />
                <AvatarFallback>
                  <IoPersonOutline size={24} />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-base font-semibold text-gray-800">
                  {passenger?.firstName || passenger?.user?.firstName}{" "}
                  {passenger?.lastName || passenger?.user?.lastName}
                </span>
                <small className="text-gray-500">
                  {passenger?.email || passenger?.user?.email}
                </small>
                {(passenger?.phone || passenger?.user?.phone) && (
                  <small className="text-gray-500">
                    {passenger?.phone || passenger?.user?.phone}
                  </small>
                )}
                <small className="text-gray-400 font-mono text-[11px] mt-1">
                  Passenger ID: {passenger?.id || "—"}
                </small>
              </div>
            </div>
          </div>

          {/* Driver info (reported) */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Car size={16} /> Driver (Reported)
            </h2>
            <div className="flex items-center gap-x-4">
              <Avatar className="h-14 w-14">
                <AvatarImage
                  src={driver?.profileImage || driver?.user?.profileImage}
                />
                <AvatarFallback>
                  <IoPersonOutline size={24} />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-base font-semibold text-gray-800">
                  {driver?.firstName || driver?.user?.firstName}{" "}
                  {driver?.lastName || driver?.user?.lastName}
                </span>
                <small className="text-gray-500">
                  {driver?.email || driver?.user?.email}
                </small>
                {(driver?.phone || driver?.user?.phone) && (
                  <small className="text-gray-500">
                    {driver?.phone || driver?.user?.phone}
                  </small>
                )}
                <small className="text-gray-400 font-mono text-[11px] mt-1">
                  Driver ID: {driver?.id || "—"}
                </small>
              </div>
            </div>
          </div>

          {/* Trip info */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Route size={16} /> Trip details
            </h2>
            <InfoRow
              label="From"
              value={
                trip?.departureLocation?.name ||
                trip?.departureLocation ||
                "—"
              }
              icon={<MapPin size={12} />}
            />
            <InfoRow
              label="To"
              value={
                trip?.arrivalDestination?.[0]?.name ||
                trip?.arrivalDestination?.[0]?.address ||
                trip?.arrivalDestination?.name ||
                "—"
              }
              icon={<MapPin size={12} />}
            />
            <InfoRow
              label="Departure"
              value={formatDate(trip?.departureDate, trip?.departureTime)}
              icon={<Calendar size={12} />}
            />
            <InfoRow
              label="Arrival"
              value={formatDate(trip?.arrivalDate, trip?.arrivalTime)}
              icon={<Calendar size={12} />}
            />
            <InfoRow
              label="Trip reference"
              value={trip?.reference || "—"}
              icon={<Receipt size={12} />}
              mono
            />
            <InfoRow
              label="Trip price"
              value={formatCurrency(Number(trip?.price ?? 0))}
              icon={<CreditCard size={12} />}
            />
            <InfoRow
              label="Seats (booked / total)"
              value={`${trip?.bookedSeats ?? 0} / ${trip?.totalSeats ?? 0}`}
              icon={<User size={12} />}
            />
            <InfoRow
              label="Trip status"
              value={trip?.status || "—"}
              icon={<AlertCircle size={12} />}
            />
            {trip?.bookingClosingDate && (
              <InfoRow
                label="Booking closed"
                value={formatDate(
                  trip?.bookingClosingDate,
                  trip?.bookingClosingTime
                )}
                icon={<Timer size={12} />}
              />
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* Location + Map */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <MapPin size={16} /> Passenger's location when reporting
            </h2>
            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-x-2 px-4 py-2 rounded-lg bg-[#E6F4FF] text-[#1E90FF] hover:bg-[#CFE9FF] transition font-medium text-sm mb-4"
            >
              <MapPin size={16} />
              {lat}, {lng}
            </a>

            <div className="rounded-lg overflow-hidden border border-gray-200">
              <iframe
                title="Passenger location"
                src={mapEmbed}
                width="100%"
                height="320"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="rounded-lg bg-gray-50 p-3">
                <span className="text-[11px] text-gray-500 flex items-center gap-x-1">
                  <Ruler size={11} /> Distance from pickup
                </span>
                <p className="text-sm font-semibold text-gray-800 mt-1">
                  {distanceKm ? `${distanceKm} km` : "—"}
                </p>
                {data.distanceFromPickupMeters != null && (
                  <small className="text-[10px] text-gray-400">
                    {data.distanceFromPickupMeters} m
                  </small>
                )}
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <span className="text-[11px] text-gray-500 flex items-center gap-x-1">
                  <Timer size={11} /> Report window
                </span>
                <p className="text-xs font-semibold text-gray-800 mt-1">
                  {formatDateTime(data.windowOpensAt)}
                </p>
                <small className="text-[10px] text-gray-400">
                  to {formatDateTime(data.windowClosesAt)}
                </small>
              </div>
            </div>

            <p className="text-xs text-gray-400 mt-3">
              Compare this location with the trip's departure point to verify
              the passenger was actually there.
            </p>
          </div>

          {/* Booking details */}
          {booking && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
                <CreditCard size={16} /> Booking & payment
              </h2>
              <InfoRow
                label="Booking code"
                value={booking.bookingCode || "—"}
                icon={<Receipt size={12} />}
                mono
              />
              <InfoRow
                label="Booking status"
                value={booking.status || "—"}
                icon={<AlertCircle size={12} />}
              />
              <InfoRow
                label="Payment status"
                value={booking.paymentStatus || "—"}
                icon={<CreditCard size={12} />}
              />
              <InfoRow
                label="Payment reference"
                value={booking.paymentReference || "—"}
                icon={<Receipt size={12} />}
                mono
              />
              <InfoRow
                label="Amount paid"
                value={formatCurrency(Number(booking.amountPaid ?? 0))}
                icon={<CreditCard size={12} />}
              />
              <InfoRow
                label="Total amount"
                value={formatCurrency(Number(booking.totalAmount ?? 0))}
                icon={<CreditCard size={12} />}
              />
              {Number(booking.discountAmount ?? 0) > 0 && (
                <InfoRow
                  label="Discount"
                  value={formatCurrency(Number(booking.discountAmount))}
                  icon={<CreditCard size={12} />}
                />
              )}
              <InfoRow
                label="Seats"
                value={booking.seats ?? "—"}
                icon={<User size={12} />}
              />
              <InfoRow
                label="Ticket token"
                value={booking.ticketToken || "—"}
                icon={<Receipt size={12} />}
                mono
              />
              <InfoRow
                label="Checked in"
                value={booking.isCheckedIn ? "Yes" : "No"}
                icon={<CheckCircle2 size={12} />}
              />
              {booking.metadata?.totalBeforeDiscount != null && (
                <InfoRow
                  label="Total before discount"
                  value={formatCurrency(
                    Number(booking.metadata.totalBeforeDiscount)
                  )}
                  icon={<CreditCard size={12} />}
                />
              )}
              {booking.metadata?.extraLuggageCharge != null && (
                <InfoRow
                  label="Extra luggage charge"
                  value={formatCurrency(
                    Number(booking.metadata.extraLuggageCharge)
                  )}
                  icon={<CreditCard size={12} />}
                />
              )}
            </div>
          )}

          {/* Review info */}
          {(data.reviewedBy || data.reviewedAt || data.declineReason) && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
                <ShieldCheck size={16} /> Review
              </h2>
              {data.reviewedBy && (
                <InfoRow
                  label="Reviewed by"
                  value={data.reviewedBy}
                  icon={<User size={12} />}
                />
              )}
              {data.reviewedAt && (
                <InfoRow
                  label="Reviewed at"
                  value={formatDateTime(data.reviewedAt)}
                  icon={<Clock size={12} />}
                />
              )}
              {data.declineReason && (
                <InfoRow
                  label="Decline reason"
                  value={data.declineReason}
                  icon={<XCircle size={12} />}
                />
              )}
            </div>
          )}

          {/* Actions */}
          {data.status === "pending" && (
            <div className="bg-white rounded-xl p-5 flex flex-col gap-3">
              <Button
                className="w-full bg-[#00B771] hover:bg-[#009b5f] text-white"
                onClick={() => setShowApproveModal(true)}
                disabled={approving || declining}
              >
                Approve refund
              </Button>
              <Button
                variant="outline"
                className="w-full border-red-300 text-red-600 hover:bg-red-50"
                onClick={() => setShowDeclineModal(true)}
                disabled={approving || declining}
              >
                Decline refund
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Approve modal */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold mb-2">Approve refund</h3>
            <p className="text-sm text-gray-500 mb-4">
              This will refund{" "}
              <span className="font-semibold text-[#00B771]">
                {formatCurrency(Number(data.amount ?? 0))}
              </span>{" "}
              to the passenger. Add an optional admin note.
            </p>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Optional admin note..."
              className="w-full border rounded-lg p-3 text-sm mb-4 min-h-[100px]"
            />
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowApproveModal(false)}
                disabled={approving}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#00B771] hover:bg-[#009b5f] text-white"
                onClick={handleApprove}
                disabled={approving}
              >
                {approving ? "Approving..." : "Confirm"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Decline modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold mb-2">Decline refund</h3>
            <p className="text-sm text-gray-500 mb-4">
              Please provide a reason. This will be shown to the passenger.
            </p>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason for declining..."
              className="w-full border rounded-lg p-3 text-sm mb-4 min-h-[100px]"
            />
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeclineModal(false)}
                disabled={declining}
              >
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleDecline}
                disabled={declining || !declineReason.trim()}
              >
                {declining ? "Declining..." : "Confirm decline"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerRefundDetails;