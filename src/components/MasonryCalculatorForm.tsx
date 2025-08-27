import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Calculator, Plus, Trash } from "lucide-react";
import useMasonryCalculator from "@/hooks/useMasonryCalculator";
import { useUserSettings } from "@/hooks/useUserSettings";
import { useToast } from "@/hooks/use-toast";

// ✅ Block types with standard sizes (in meters)
const blockTypes = [
  { id: 1, name: "Standard Block (400×200×200mm)", size: { length: 0.4, height: 0.2, thickness: 0.2 } },
  { id: 2, name: "Half Block (400×200×100mm)", size: { length: 0.4, height: 0.2, thickness: 0.1 } },
  { id: 3, name: "Brick (225×112.5×75mm)", size: { length: 0.225, height: 0.075, thickness: 0.1125 } },
  { id: 4, name: "Custom", size: null },
];

const doorTypes = ["Flush", "Panel", "Metal", "Glass"];
const windowGlassTypes = ["Clear", "Tinted", "Frosted"];
const frameTypes = ["Wood", "Steel", "Aluminum"];
const plasterOptions = ["None", "One Side", "Both Sides"];
const standardDoorSizes = ["0.9 × 2.1 m", "1.0 × 2.1 m", "1.2 × 2.4 m"];
const standardWindowSizes = ["1.2 × 1.2 m", "1.5 × 1.2 m", "2.0 × 1.5 m"];

export default function MasonryCalculatorForm({ quote, setQuote }) {
  const { addWall, removeEntry, addDoor, addWindow, removeNested, removeWall, handleNestedChange, calculateMasonry, handleWallChange } = useMasonryCalculator({ setQuote, quote });
  const { roomTypes } = useUserSettings();
  const { toast } = useToast();

  // ✅ On mount: if no rooms, initialize one; if parsed rooms exist, don’t override
  useEffect(() => {
    if (!quote.rooms || quote.rooms.length === 0) {
      // Only add default room if truly empty
      setQuote((prev) => ({
        ...prev,
        rooms: [
          {
            room_name: '',
            length: '',
            width: '',
            height: '3',
            doors: [],
            windows: [],
            blockType: 'Standard Block (400×200×200mm)',
            plaster: 'Both Sides',
            wallArea: 0,
            openings: 0,
            netArea: 0,
            blocks: 0,
            mortar: 0,
            plaster: 0,
            blockCost: 0,
            mortarCost: 0,
            plasterCost: 0,
            openingsCost: 0,
            totalCost: 0
          }
        ]
      }));
    } else {
      // ✅ If rooms already exist (from parsed plan), show success
      const roomCount = quote.rooms.length;
      toast({
        title: "Rooms Loaded",
        description: `Auto-filled ${roomCount} room(s) from your uploaded plan.`,
        duration: 5000,
      });
    }
  }, [quote.rooms, setQuote, toast]);

  return (
    <div className="space-y-4">
      {quote.rooms.map((wall, index) => (
        <div
          key={index}
          className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3 items-start border p-4 rounded-xl shadow-sm bg-white dark:bg-gray-800"
        >
          {/* Room Type */}
          <Select
            value={wall.room_name || ""}
            onValueChange={(value) => handleWallChange(index, "room_name", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select room type" />
            </SelectTrigger>
            <SelectContent>
              {roomTypes.length > 0 ? (
                roomTypes.map((r) => (
                  <SelectItem key={r.id} value={r.name}>
                    {r.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="Bedroom">Bedroom</SelectItem>
              )}
            </SelectContent>
          </Select>

          {/* Length */}
          <Input
            placeholder="Length (m)"
            type="number"
            min="0"
            step="0.01"
            value={wall.length}
            onChange={(e) => handleWallChange(index, "length", e.target.value)}
            className="dark:bg-gray-700"
          />

          {/* Width */}
          <Input
            placeholder="Width (m)"
            type="number"
            min="0"
            step="0.01"
            value={wall.width}
            onChange={(e) => handleWallChange(index, "width", e.target.value)}
            className="dark:bg-gray-700"
          />

          {/* Height */}
          <Input
            placeholder="Height (m)"
            type="number"
            min="0"
            step="0.01"
            value={wall.height}
            onChange={(e) => handleWallChange(index, "height", e.target.value)}
            className="dark:bg-gray-700"
          />

          {/* Block Type */}
          <Select
            value={wall.blockType || ""}
            onValueChange={(value) => handleWallChange(index, "blockType", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Block Type" />
            </SelectTrigger>
            <SelectContent>
              {blockTypes.map((b) => (
                <SelectItem key={b.id} value={b.name}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Custom Block Input */}
          {wall.blockType === "Custom" && (
            <div className="col-span-3 grid grid-cols-3 gap-2 mt-2">
              <Input
                placeholder="Length (m)"
                type="number"
                step="0.01"
                value={wall.customBlock?.length || ""}
                onChange={(e) =>
                  handleWallChange(index, "customBlock", {
                    ...wall.customBlock,
                    length: e.target.value,
                  })
                }
              />
              <Input
                placeholder="Height (m)"
                type="number"
                step="0.01"
                value={wall.customBlock?.height || ""}
                onChange={(e) =>
                  handleWallChange(index, "customBlock", {
                    ...wall.customBlock,
                    height: e.target.value,
                  })
                }
              />
              <Input
                placeholder="Thickness (m)"
                type="number"
                step="0.01"
                value={wall.customBlock?.thickness || ""}
                onChange={(e) =>
                  handleWallChange(index, "customBlock", {
                    ...wall.customBlock,
                    thickness: e.target.value,
                  })
                }
              />
            </div>
          )}

          {/* Plaster */}
          <Select
            value={wall.plaster || ""}
            onValueChange={(value) => handleWallChange(index, "plaster", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Plastering" />
            </SelectTrigger>
            <SelectContent>
              {plasterOptions.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* --- Doors --- */}
          <div className="col-span-3 space-y-2 mt-3">
            <h3 className="font-medium text-gray-700 dark:text-gray-300">Doors</h3>
            {wall.doors?.map((door: any, dIndex: number) => (
              <div key={dIndex} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center border p-2 rounded-lg bg-gray-50 dark:bg-gray-700">
                <Select
                  value={door.sizeType || "standard"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "doors", dIndex, "sizeType", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Size Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>

                {door.sizeType === "standard" && (
                  <Select
                    value={door.standardSize || "0.9 × 2.1 m"}
                    onValueChange={(value) =>
                      handleNestedChange(index, "doors", dIndex, "standardSize", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Standard Size" />
                    </SelectTrigger>
                    <SelectContent>
                      {standardDoorSizes.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {door.sizeType === "custom" && (
                  <>
                    <Input
                      placeholder="Height (m)"
                      type="number"
                      step="0.01"
                      value={door.custom?.height || ""}
                      onChange={(e) =>
                        handleNestedChange(index, "doors", dIndex, "custom", {
                          ...door.custom,
                          height: e.target.value,
                        })
                      }
                    />
                    <Input
                      placeholder="Width (m)"
                      type="number"
                      step="0.01"
                      value={door.custom?.width || ""}
                      onChange={(e) =>
                        handleNestedChange(index, "doors", dIndex, "custom", {
                          ...door.custom,
                          width: e.target.value,
                        })
                      }
                    />
                  </>
                )}

                <Select
                  value={door.type || "Flush"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "doors", dIndex, "type", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Door Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {doorTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={door.frame || "Wood"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "doors", dIndex, "frame", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Frame Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {frameTypes.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  placeholder="Qty"
                  type="number"
                  min="1"
                  value={door.count || 1}
                  onChange={(e) =>
                    handleNestedChange(index, "doors", dIndex, "count", e.target.value)
                  }
                />

                <Button
                  size="icon"
                  variant="destructive"
                  onClick={() => removeNested(index, "doors", dIndex)}
                >
                  <Trash className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => addDoor(index)}>
              <Plus className="w-4 h-4 mr-1" /> Add Door
            </Button>
          </div>

          {/* --- Windows --- */}
          <div className="col-span-3 space-y-2 mt-3">
            <h3 className="font-medium text-gray-700 dark:text-gray-300">Windows</h3>
            {wall.windows?.map((win: any, wIndex: number) => (
              <div key={wIndex} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center border p-2 rounded-lg bg-gray-50 dark:bg-gray-700">
                <Select
                  value={win.sizeType || "standard"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "windows", wIndex, "sizeType", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Size Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>

                {win.sizeType === "standard" && (
                  <Select
                    value={win.standardSize || "1.2 × 1.2 m"}
                    onValueChange={(value) =>
                      handleNestedChange(index, "windows", wIndex, "standardSize", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Standard Size" />
                    </SelectTrigger>
                    <SelectContent>
                      {standardWindowSizes.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {win.sizeType === "custom" && (
                  <>
                    <Input
                      placeholder="Height (m)"
                      type="number"
                      step="0.01"
                      value={win.custom?.height || ""}
                      onChange={(e) =>
                        handleNestedChange(index, "windows", wIndex, "custom", {
                          ...win.custom,
                          height: e.target.value,
                        })
                      }
                    />
                    <Input
                      placeholder="Width (m)"
                      type="number"
                      step="0.01"
                      value={win.custom?.width || ""}
                      onChange={(e) =>
                        handleNestedChange(index, "windows", wIndex, "custom", {
                          ...win.custom,
                          width: e.target.value,
                        })
                      }
                    />
                  </>
                )}

                <Select
                  value={win.glass || "Clear"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "windows", wIndex, "glass", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Glass Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {windowGlassTypes.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={win.frame || "Aluminum"}
                  onValueChange={(value) =>
                    handleNestedChange(index, "windows", wIndex, "frame", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Frame Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {frameTypes.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  placeholder="Qty"
                  type="number"
                  min="1"
                  value={win.count || 1}
                  onChange={(e) =>
                    handleNestedChange(index, "windows", wIndex, "count", e.target.value)
                  }
                />

                <Button
                  size="icon"
                  variant="destructive"
                  onClick={() => removeEntry(index, "windows", wIndex)}
                >
                  <Trash className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => addWindow(index)}>
              <Plus className="w-4 h-4 mr-1" /> Add Window
            </Button>
          </div>

          {/* Remove Room */}
          <div className="col-span-3 flex justify-end">
            <Button variant="destructive" size="sm" onClick={() => removeWall(index)}>
              <Trash className="w-4 h-4 mr-1" /> Remove Room
            </Button>
          </div>
        </div>
      ))}

      {/* Add Room Button */}
      <div className="flex gap-3">
        <Button onClick={addWall} variant="outline" size="sm">
          <Plus className="w-4 h-4 mr-1" /> Add Room
        </Button>

        <Button onClick={calculateMasonry} variant="default" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
          <Calculator className="w-4 h-4 mr-1" /> Calculate Masonry
        </Button>
      </div>
    </div>
  );
}