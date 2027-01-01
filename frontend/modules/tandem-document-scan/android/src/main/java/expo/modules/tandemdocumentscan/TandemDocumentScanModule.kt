package expo.modules.tandemdocumentscan

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException

class TandemDocumentScanModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TandemDocumentScan")

    AsyncFunction("recognizeText") { imageUri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("ERR_SCAN_CONTEXT", "The scanner is unavailable.", null)
        return@AsyncFunction
      }

      val image = try {
        InputImage.fromFilePath(context, Uri.parse(imageUri))
      } catch (error: IOException) {
        promise.reject("ERR_SCAN_IMAGE", "Could not open the selected image.", error)
        return@AsyncFunction
      } catch (error: IllegalArgumentException) {
        promise.reject("ERR_SCAN_IMAGE", "Could not open the selected image.", error)
        return@AsyncFunction
      } catch (error: SecurityException) {
        promise.reject("ERR_SCAN_IMAGE", "Could not open the selected image.", error)
        return@AsyncFunction
      }

      val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      recognizer.process(image).addOnCompleteListener { task ->
        recognizer.close()
        if (task.isSuccessful) {
          promise.resolve(task.result.text)
        } else {
          promise.reject("ERR_SCAN_RECOGNITION", "Could not read the document.", task.exception)
        }
      }
    }
  }
}
