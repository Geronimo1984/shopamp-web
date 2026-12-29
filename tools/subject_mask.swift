// Маска предмета на каждой картинке: swiftc -O tools/subject_mask.swift -o <куда> && <куда> <папка с png> <папка для масок>
// Тот же механизм macOS, что отделяет предмет от фона в «Фото»; работает на компьютере, без сети.
import CoreImage
import Foundation
import Vision

let input = URL(fileURLWithPath: CommandLine.arguments[1]), output = URL(fileURLWithPath: CommandLine.arguments[2])
let context = CIContext()
for file in try FileManager.default.contentsOfDirectory(at: input, includingPropertiesForKeys: nil) where file.pathExtension == "png" {
    try autoreleasepool {
        let handler = VNImageRequestHandler(url: file), request = VNGenerateForegroundInstanceMaskRequest()
        try handler.perform([request])
        guard let found = request.results?.first else { return print("не найдено:", file.lastPathComponent) }
        let mask = CIImage(cvPixelBuffer: try found.generateScaledMaskForImage(forInstances: found.allInstances, from: handler))
        try context.writePNGRepresentation(of: mask, to: output.appendingPathComponent(file.lastPathComponent), format: .L8, colorSpace: CGColorSpaceCreateDeviceGray())
    }
}
