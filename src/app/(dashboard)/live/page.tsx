"use client";

import React, { useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, MapPin, Clock, Radio } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { IoPersonOutline } from "react-icons/io5";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useGetAllTripsQuery } from "@/redux/services/Slices/tripsApiSlice";
import { formatDistanceStrict } from "date-fns";
import Pagination from "@/components/Pagination";

const getTripDuration = (data: any) => {
  try {
    if (data?.duration) return data.duration;
    if (
      !data?.departureDate ||
      !data?.departureTime ||
      !data?.arrivalDate ||
      !data?.arrivalTime
    ) {
      return "N/A";
    }
    const dep = new Date(`${data.departureDate}T${data.departureTime}`);
    const arr = new Date(`${data.arrivalDate}T${data.arrivalTime}`);
    if (isNaN(dep.getTime()) || isNaN(arr.getTime())) return "N/A";
    return formatDistanceStrict(dep, arr);
  } catch {
    return "N/A";
  }
};

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const CoordinatePill = ({
  lat,
  lng,
}: {
  lat?: number | string;
  lng?: number | string;
}) => {
  const hasCoords =
    lat !== undefined && lat !== null && lng !== undefined && lng !== null;
  if (!hasCoords) return <span className="text-gray-400">—</span>;

  return (
    <a
      href={`https://www.google.com/maps?q=${lat},${lng}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-x-1 px-2 py-1 rounded-md bg-[#E6F4FF] text-[#1E90FF] hover:bg-[#CFE9FF] transition text-xs font-medium"
      title={`Open ${lat}, ${lng} in Google Maps`}
    >
      <MapPin size={12} />
      <span>
        {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
      </span>
    </a>
  );
};

const LiveTrips = () => {
  const router = useRouter();
  const [page, setPage] = useState(1);

  const {
    data: active,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAllTripsQuery(
    { status: "active", page },
    {
      pollingInterval: 15000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const trips = active?.result?.data;
  const totalPages = active?.result?.meta?.pageCount;
  const loading = isLoading || isFetching;

  const onPageChange = (pageNumber: number) => {
    if (!isLoading && pageNumber !== page) {
      setPage(pageNumber);
    }
  };

  return (
    <div className="bg-white rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-x-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00B771] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#00B771]" />
          </span>
          <Radio className="text-[#00B771]" size={20} />
          <h1 className="text-lg font-semibold text-gray-800">Live Trips</h1>
          <span className="text-xs text-gray-400">
            auto-refreshes every 15s
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="text-xs"
        >
          Refresh now
        </Button>
      </div>

      <ScrollArea className="w-full">
        {loading ? (
          <Table className="min-w-[900px] py-2">
            <TableHeader>
              <TableRow className="text-[10px] lg:text-sm text-center">
                <TableHead className="text-xs font-bold w-1/5 text-left">
                  Trip
                </TableHead>
                <TableHead className="text-xs font-bold w-1/5 text-left">
                  Driver
                </TableHead>
                <TableHead className="text-xs font-bold w-1/5 text-left">
                  Route
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Departure
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Duration
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Location
                </TableHead>
                <TableHead className="text-xs font-bold w-1/6 text-center">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <TableRow key={i}>
                  {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full bg-gray-400" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : isError ? (
          <div className="flex items-center w-full h-[357px] flex-col justify-center">
            <Image
              src={"/nodata.svg"}
              alt=""
              width={200}
              height={200}
              className="object-cover me-5"
            />
            <h1 className="mt-8 text-lg text-center font-semibold">
              Failed to load live trips
            </h1>
            <Button className="mt-4" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : trips?.length > 0 ? (
          <ScrollArea>
            <Table className="min-w-[1100px] py-2">
              <TableHeader>
                <TableRow className="text-[10px] lg:text-sm text-center">
                  <TableHead className="text-xs font-bold w-1/5 text-left">
                    Trip
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/5 text-left">
                    Driver
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/5 text-left">
                    Route
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/6 text-center">
                    Departure
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/6 text-center">
                    Duration
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/6 text-center">
                    Location
                  </TableHead>
                  <TableHead className="text-xs font-bold w-1/6 text-center">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips?.map((data: any) => {
                  const driver = data.driver || data.assignedDriver;
                  return (
                    <TableRow
                      key={data.id}
                      className="text-xs text-center lg:text-sm"
                    >
                      {/* Trip ID */}
                      <TableCell className="w-1/5 py-5 text-left">
                        <div className="flex flex-col">
                          <span className="font-medium">
                            #{data.tripCode || data.id?.slice(0, 8)}
                          </span>
                          {data.vehicle && (
                            <small className="font-light text-gray-500">
                              Vehicle:{" "}
                              {data.vehicle?.plateNumber ||
                                data.vehicle?.name ||
                                "—"}
                            </small>
                          )}
                        </div>
                      </TableCell>

                      {/* Driver */}
                      <TableCell className="w-1/5 py-5 text-left">
                        <div className="flex items-center gap-x-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage
                              src={
                                driver?.profileImage &&
                                /^https?:\/\//.test(driver.profileImage)
                                  ? driver.profileImage
                                  : undefined
                              }
                            />
                            <AvatarFallback>
                              <IoPersonOutline />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {driver?.firstName} {driver?.lastName}
                            </span>
                            <small className="font-light">
                              {driver?.email}
                            </small>
                            {driver?.phone && (
                              <small className="font-light text-gray-500">
                                {driver.phone}
                              </small>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Route */}
                      <TableCell className="w-1/5 py-5 text-left">
                        <div className="flex flex-col">
                          <small className="font-light flex gap-x-2">
                            <span className="font-normal">From:</span>{" "}
                            {data.departureLocation?.name ||
                              data.departureLocation ||
                              "—"}
                          </small>
                          <small className="mt-1 font-light flex gap-x-2">
                            <span className="font-normal">To:</span>{" "}
                            {data.arrivalDestination?.[0]?.name ||
                              data.arrivalDestination?.name ||
                              "—"}
                          </small>
                        </div>
                      </TableCell>

                      {/* Departure */}
                      <TableCell className="w-1/6 py-5">
                        <div className="flex flex-col items-center gap-y-1">
                          <span className="inline-flex items-center gap-x-1 text-xs text-gray-600">
                            <Clock size={12} />
                            {data.departureDate
                              ? `${data.departureDate} ${data.departureTime || ""}`
                              : formatDateTime(data.departureAt)}
                          </span>
                        </div>
                      </TableCell>

                      {/* Duration */}
                      <TableCell className="w-1/6 py-5">
                        {getTripDuration(data)}
                      </TableCell>

                      {/* Location (last known) */}
                      <TableCell className="w-1/6 py-5">
                        <div className="flex flex-col items-center gap-y-1">
                          <CoordinatePill
                            lat={
                              data.currentLatitude ??
                              data.driver?.latitude ??
                              data.latitude
                            }
                            lng={
                              data.currentLongitude ??
                              data.driver?.longitude ??
                              data.longitude
                            }
                          />
                          {data.lastLocationAt && (
                            <small className="text-[10px] text-gray-400">
                              {formatDateTime(data.lastLocationAt)}
                            </small>
                          )}
                        </div>
                      </TableCell>

                      {/* Action */}
                      <TableCell className="py-5 text-center w-[100px]">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="center"
                            className="cursor-pointer"
                          >
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/trips/${data?.id}`)
                              }
                              className="w-full text-center cursor-pointer"
                            >
                              View details
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        ) : (
          <div className="flex items-center w-full h-[357px] flex-col justify-center">
            <Image
              src={"/nodata.svg"}
              alt=""
              width={200}
              height={200}
              className="object-cover me-5"
            />
            <h1 className="mt-8 text-lg text-center font-semibold">
              No Active Trips
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Trips that are currently on the road will appear here.
            </p>
          </div>
        )}
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {totalPages > 1 && (
        <div className="pt-10">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default LiveTrips;