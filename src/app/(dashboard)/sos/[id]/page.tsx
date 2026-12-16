"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { IoPersonOutline } from "react-icons/io5";
import { MapPin, Clock, User, Car, ArrowLeft, ShieldAlert, Phone } from "lucide-react";
import {
  useGetSingleSOSQuery,
  useAcknowledgeSOSMutation,
  useResolveSOSMutation,
} from "@/redux/services/Slices/sosApiSlice";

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

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  active: { bg: "#FFE6E6", text: "#FF4500", label: "Active" },
  acknowledged: { bg: "#FFF4E6", text: "#FFA500", label: "Acknowledged" },
  resolved: { bg: "#CCFFCD", text: "#00B771", label: "Resolved" },
  cancelled: { bg: "#F1F1F1", text: "#6B7280", label: "Cancelled" },
};

const StatusBadge = ({ status }: { status?: string }) => {
  const key = (status || "").toLowerCase();
  const style =
    STATUS_STYLES[key] || {
      bg: "#F1F1F1",
      text: "#6B7280",
      label: status || "N/A",
    };
  return (
    <div
      className="flex items-center gap-x-2 py-1 px-3 rounded-full"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: style.text }}
      ></span>
      <span className="font-semibold capitalize text-xs">{style.label}</span>
    </div>
  );
};

const SOSDetails = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const {
    data: response,
    isLoading,
    isError,
  } = useGetSingleSOSQuery(id);

  const [acknowledgeSOS, { isLoading: acknowledging }] =
    useAcknowledgeSOSMutation();
  const [resolveSOS, { isLoading: resolving }] = useResolveSOSMutation();

  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveNote, setResolveNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const data = response?.result || response?.data;

  const handleAcknowledge = async () => {
    setActionError(null);
    try {
      await acknowledgeSOS(id).unwrap();
    } catch (err) {
      setActionError("Failed to acknowledge SOS. Please try again.");
    }
  };

  const handleResolve = async () => {
    setActionError(null);
    try {
      await resolveSOS({ id, note: resolveNote }).unwrap();
      setShowResolveModal(false);
      setResolveNote("");
    } catch (err) {
      setActionError("Failed to resolve SOS. Please try again.");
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
            Failed to load SOS details
          </h2>
          <Button className="mt-4" onClick={() => router.push("/sos")}>
            Back to SOS Alerts
          </Button>
        </div>
      </div>
    );
  }

  const role = (data.userRole || "—").toLowerCase();
  const lat = data.latitude;
  const lng = data.longitude;
  const mapEmbed = `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
  const mapLink =
    data.mapUrl || `https://www.google.com/maps?q=${lat},${lng}`;

  const isActive = data.status === "active";
  const isAcknowledged = data.status === "acknowledged";
  const isResolved = data.status === "resolved";
  const isCancelled = data.status === "cancelled";

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-x-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-full hover:bg-gray-200 transition"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-x-2">
            <ShieldAlert className="text-[#FF4500]" size={22} />
            SOS Alert
          </h1>
          <StatusBadge status={data.status} />
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-x-3">
          {isActive && (
            <Button
              onClick={handleAcknowledge}
              disabled={acknowledging || resolving}
              className="bg-[#FFA500] hover:bg-[#E69500] text-white"
            >
              {acknowledging ? "Acknowledging..." : "Acknowledge"}
            </Button>
          )}
          {(isActive || isAcknowledged) && (
            <Button
              onClick={() => setShowResolveModal(true)}
              disabled={resolving || acknowledging}
              className="bg-[#00B771] hover:bg-[#009b5f] text-white"
            >
              {resolving ? "Resolving..." : "Resolve"}
            </Button>
          )}
        </div>
      </div>

      {/* Inline error */}
      {actionError && (
        <div className="mb-4 p-3 rounded-md bg-[#FFE6E6] text-[#FF4500] text-sm">
          {actionError}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* User info — flat fields from API */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              {role === "driver" ? <Car size={16} /> : <User size={16} />}
              {role === "driver" ? "Driver" : "Passenger"}
            </h2>
            <div className="flex items-center gap-x-4">
              <Avatar className="h-14 w-14">
                <AvatarImage src={data.profileImage} />
                <AvatarFallback>
                  <IoPersonOutline size={24} />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-base font-semibold text-gray-800">
                  {data.fullName || "—"}
                </span>
                {data.email && (
                  <small className="text-gray-500">{data.email}</small>
                )}
                {data.phone && (
                  <small className="text-gray-500 inline-flex items-center gap-x-1">
                    <Phone size={11} />
                    {data.phone}
                  </small>
                )}
                <small className="text-gray-400 text-[11px] mt-1">
                  User ID: {data.userId ?? "—"}
                </small>
              </div>
            </div>
          </div>

          {/* Raised at */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Clock size={16} /> Raised at
            </h2>
            <p className="text-2xl font-bold text-gray-800">
              {formatDateTime(data.createdAt)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              The exact moment the SOS button was pressed
            </p>
            {data.lastLocationAt && (
              <p className="text-xs text-gray-500 mt-3">
                Last location ping:{" "}
                <span className="font-medium">
                  {formatDateTime(data.lastLocationAt)}
                </span>
              </p>
            )}
          </div>

          {/* Trip info — API returns tripId only */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4">
              Trip
            </h2>
            {data.tripId ? (
              <div className="flex flex-col gap-y-1">
                <small className="text-gray-500">Linked trip ID</small>
                <p className="font-medium text-gray-800 break-all">
                  #{data.tripId}
                </p>
              </div>
            ) : (
              <span className="italic text-sm text-gray-400">
                Not linked to a trip
              </span>
            )}
          </div>

          {/* Message from user (if any) */}
          {data.message && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4">
                Message from user
              </h2>
              <p className="text-sm text-gray-800">{data.message}</p>
            </div>
          )}

          {/* Admin note (if any) */}
          {data.adminNote && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4">
                Admin Note
              </h2>
              <p className="text-sm text-gray-800">{data.adminNote}</p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* Location + Map */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <MapPin size={16} /> Location when SOS was raised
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
                title="SOS location"
                src={mapEmbed}
                width="100%"
                height="320"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <p className="text-xs text-gray-400 mt-2">
              Use this location to dispatch help or verify the user's position.
            </p>
          </div>

          {/* Location trail */}
          {data.locationTrail?.length > 0 && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
                <MapPin size={16} /> Location trail ({data.locationTrail.length})
              </h2>
              <div className="flex flex-col gap-y-2 max-h-[260px] overflow-y-auto pr-1">
                {[...data.locationTrail]
                  .reverse()
                  .map((p: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs border-b border-gray-100 pb-2 last:border-0"
                    >
                      <span className="text-gray-500 inline-flex items-center gap-x-1">
                        <Clock size={11} />
                        {formatDateTime(p.at)}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${p.lat},${p.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1E90FF] hover:underline font-medium"
                      >
                        {Number(p.lat).toFixed(5)}, {Number(p.lng).toFixed(5)}
                      </a>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Status timeline */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4">
              Status timeline
            </h2>
            <div className="flex flex-col gap-y-3 text-sm">
              {/* Raised */}
              <div className="flex items-start gap-x-3">
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full ${
                    isActive || isAcknowledged || isResolved
                      ? "bg-[#FF4500]"
                      : "bg-gray-300"
                  }`}
                />
                <div className="flex flex-col">
                  <span
                    className={
                      isActive || isAcknowledged || isResolved
                        ? "text-[#FF4500] font-medium"
                        : "text-gray-400"
                    }
                  >
                    Raised
                  </span>
                  <small className="text-gray-400">
                    {formatDateTime(data.createdAt)}
                  </small>
                </div>
              </div>

              {/* Acknowledged */}
              <div className="flex items-start gap-x-3">
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full ${
                    data.acknowledgedAt || isAcknowledged || isResolved
                      ? "bg-[#FFA500]"
                      : "bg-gray-300"
                  }`}
                />
                <div className="flex flex-col">
                  <span
                    className={
                      data.acknowledgedAt || isAcknowledged || isResolved
                        ? "text-[#FFA500] font-medium"
                        : "text-gray-400"
                    }
                  >
                    Acknowledged
                  </span>
                  <small className="text-gray-400">
                    {data.acknowledgedAt
                      ? formatDateTime(data.acknowledgedAt)
                      : "Not yet"}
                  </small>
                  {data.acknowledgedBy && (
                    <small className="text-gray-400">
                      by {data.acknowledgedBy}
                    </small>
                  )}
                </div>
              </div>

              {/* Resolved */}
              <div className="flex items-start gap-x-3">
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full ${
                    isResolved ? "bg-[#00B771]" : "bg-gray-300"
                  }`}
                />
                <div className="flex flex-col">
                  <span
                    className={
                      isResolved
                        ? "text-[#00B771] font-medium"
                        : "text-gray-400"
                    }
                  >
                    Resolved
                  </span>
                  <small className="text-gray-400">
                    {data.resolvedAt
                      ? formatDateTime(data.resolvedAt)
                      : "Not yet"}
                  </small>
                  {data.resolvedBy && (
                    <small className="text-gray-400">
                      by {data.resolvedBy}
                    </small>
                  )}
                </div>
              </div>

              {/* Cancelled */}
              {isCancelled && (
                <div className="flex items-start gap-x-3">
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-gray-400" />
                  <div className="flex flex-col">
                    <span className="text-gray-500 font-medium">
                      Cancelled by user
                    </span>
                    <small className="text-gray-400">
                      {formatDateTime(data.updatedAt)}
                    </small>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resolve modal */}
      {showResolveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold mb-2">Resolve SOS</h3>
            <p className="text-sm text-gray-500 mb-4">
              Close this alert. Add an optional note for the record.
            </p>
            <textarea
              value={resolveNote}
              onChange={(e) => setResolveNote(e.target.value)}
              placeholder="Optional note..."
              className="w-full border rounded-lg p-3 text-sm mb-4 min-h-[100px]"
            />
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowResolveModal(false)}
                disabled={resolving}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#00B771] hover:bg-[#009b5f] text-white"
                onClick={handleResolve}
                disabled={resolving}
              >
                {resolving ? "Resolving..." : "Confirm resolve"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SOSDetails;