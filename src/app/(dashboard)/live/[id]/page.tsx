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
  Radio,
  RefreshCw,
} from "lucide-react";
import { useGetSingleTripQuery } from "@/redux/services/Slices/tripsApiSlice";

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
  active: { bg: "#CCFFCD", text: "#00B771", label: "Active" },
  upcoming: { bg: "#FFF4E6", text: "#FFA500", label: "Upcoming" },
  completed: { bg: "#E6F4FF", text: "#1E90FF", label: "Completed" },
  cancelled: { bg: "#FFE6E6", text: "#FF4500", label: "Cancelled" },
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

const LiveTripDetails = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const {
    data: response,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGetSingleTripQuery(
    { trip: id },
    {
      pollingInterval: 15000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const data = response?.result || response?.data;
  const loading = isLoading;

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="bg-white rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-gray-800">
            Failed to load trip details
          </h2>
          <Button className="mt-4" onClick={() => router.push("/trips/live")}>
            Back to Live Trips
          </Button>
        </div>
      </div>
    );
  }

  const driver = data.driver || data.assignedDriver;
  const lat =
    data.currentLatitude ?? driver?.latitude ?? data.latitude;
  const lng =
    data.currentLongitude ?? driver?.longitude ?? data.longitude;
  const mapEmbed =
    lat && lng
      ? `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`
      : null;
  const mapLink =
    lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : null;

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
            <Radio className="text-[#00B771]" size={22} />
            Live Trip #{data.tripCode || data.id?.slice(0, 8)}
          </h1>
          <StatusBadge status={data.status} />
          <span className="relative flex h-2.5 w-2.5 ml-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00B771] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00B771]" />
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-xs"
        >
          <RefreshCw
            size={14}
            className={`mr-1 ${isFetching ? "animate-spin" : ""}`}
          />
          {isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* Driver */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Car size={16} /> Driver
            </h2>
            {driver ? (
              <div className="flex items-center gap-x-4">
                <Avatar className="h-14 w-14">
                  <AvatarImage
                    src={
                      driver?.profileImage &&
                      /^https?:\/\//.test(driver.profileImage)
                        ? driver.profileImage
                        : undefined
                    }
                  />
                  <AvatarFallback>
                    <IoPersonOutline size={24} />
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-base font-semibold text-gray-800">
                    {driver?.firstName} {driver?.lastName}
                  </span>
                  <small className="text-gray-500">{driver?.email}</small>
                  {driver?.phone && (
                    <small className="text-gray-500">{driver.phone}</small>
                  )}
                </div>
              </div>
            ) : (
              <span className="italic text-sm text-gray-400">
                No driver assigned yet
              </span>
            )}
          </div>

          {/* Trip info */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4">
              Trip details
            </h2>
            <div className="flex flex-col gap-y-3">
              <div>
                <small className="text-gray-500">From</small>
                <p className="font-medium text-gray-800">
                  {data.departureLocation?.name ||
                    data.departureLocation ||
                    "—"}
                </p>
              </div>
              <div>
                <small className="text-gray-500">To</small>
                <p className="font-medium text-gray-800">
                  {data.arrivalDestination?.[0]?.name ||
                    data.arrivalDestination?.name ||
                    "—"}
                </p>
              </div>
              <div className="flex justify-between">
                <div>
                  <small className="text-gray-500">Departure</small>
                  <p className="font-medium text-gray-800">
                    {data.departureDate}{" "}
                    {data.departureTime || ""}
                  </p>
                </div>
                <div className="text-end">
                  <small className="text-gray-500">Arrival</small>
                  <p className="font-medium text-gray-800">
                    {data.arrivalDate} {data.arrivalTime || ""}
                  </p>
                </div>
              </div>
              {data.vehicle && (
                <div>
                  <small className="text-gray-500">Vehicle</small>
                  <p className="font-medium text-gray-800">
                    {data.vehicle?.plateNumber ||
                      data.vehicle?.name ||
                      "—"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Last location time */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <Clock size={16} /> Last location update
            </h2>
            <p className="text-2xl font-bold text-gray-800">
              {formatDateTime(data.lastLocationAt || data.updatedAt)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Driver's most recent GPS ping
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-6">
          {/* Live map */}
          <div className="bg-white rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
              <MapPin size={16} /> Driver's current location
            </h2>
            {mapLink ? (
              <>
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-x-2 px-4 py-2 rounded-lg bg-[#E6F4FF] text-[#1E90FF] hover:bg-[#CFE9FF] transition font-medium text-sm mb-4"
                >
                  <MapPin size={16} />
                  {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
                </a>

                <div className="rounded-lg overflow-hidden border border-gray-200">
                  <iframe
                    title="Driver live location"
                    src={mapEmbed as string}
                    width="100%"
                    height="340"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Updates automatically every 15 seconds.
                </p>
              </>
            ) : (
              <span className="italic text-sm text-gray-400">
                Driver location not available yet
              </span>
            )}
          </div>

          {/* Passengers (if any) */}
          {data.passengers?.length > 0 && (
            <div className="bg-white rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-x-2">
                <User size={16} /> Passengers ({data.passengers.length})
              </h2>
              <div className="flex flex-col gap-y-3 max-h-[300px] overflow-y-auto pr-1">
                {data.passengers.map((p: any, i: number) => (
                  <div
                    key={p.id || i}
                    className="flex items-center gap-x-3 border-b border-gray-100 pb-2 last:border-0"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarImage
                        src={
                          p.profileImage &&
                          /^https?:\/\//.test(p.profileImage)
                            ? p.profileImage
                            : undefined
                        }
                      />
                      <AvatarFallback>
                        <IoPersonOutline />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {p.firstName} {p.lastName}
                      </span>
                      <small className="text-gray-500">{p.email}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveTripDetails;