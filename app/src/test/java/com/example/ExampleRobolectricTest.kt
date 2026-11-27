package com.example

import android.app.Application
import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.example.model.ForensicAnalysisUiState
import com.example.model.RiskLevel
import com.example.model.TacticalLinkMode
import com.example.ui.MosfadViewModel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class ExampleRobolectricTest {

    @Test
    fun `app name matches MOSFAD Diskomlekau`() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val appName = context.getString(R.string.app_name)
        assertEquals("MOSFAD Diskomlekau", appName)
    }

    @Test
    fun `initial state has zero simulated alerts and supports real backend validation`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val viewModel = MosfadViewModel(app)

        val initial = viewModel.uiState.value
        assertEquals(7, initial.totalDevicesCount)
        assertEquals(0, initial.alerts.size)
        assertEquals(TacticalLinkMode.ACTIVE, initial.tacticalLinkMode)

        // Toggle Tactical Link to Offline Cache
        viewModel.toggleTacticalLink()
        assertEquals(TacticalLinkMode.OFFLINE_CACHE, viewModel.uiState.value.tacticalLinkMode)

        // Attempting backend analysis while offline yields explicit error state
        viewModel.analyzeSelectedDeviceWithBackend("proc=test")
        assertTrue(viewModel.uiState.value.forensicState is ForensicAnalysisUiState.Error)

        // Enroll a new client adds device and operational enrollment log
        viewModel.enrollNewClient("GARUDA-99", "Rugged X1", "DISKOMLEKAU-OPS")
        assertEquals(8, viewModel.uiState.value.totalDevicesCount)
        assertEquals("GARUDA-99", viewModel.uiState.value.selectedDevice?.callsign)
        assertEquals(1, viewModel.uiState.value.alerts.size)

        // Select critical device VIPER-03 and isolate it via IRT
        viewModel.selectDevice("dev-viper-03")
        viewModel.toggleIsolateSelectedDevice()
        assertEquals(0, viewModel.uiState.value.criticalThreatsCount)
        assertTrue(viewModel.uiState.value.selectedDevice?.isIsolated == true)
    }

    @Test
    fun `batch checkbox selection supports mass isolate and mass re-enroll`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val viewModel = MosfadViewModel(app)

        // Select multiple devices for batch action
        viewModel.toggleDeviceChecked("dev-viper-03")
        viewModel.toggleDeviceChecked("dev-shadow-09")
        assertEquals(2, viewModel.uiState.value.checkedDevicesCount)

        // Mass isolate selected devices
        viewModel.batchIsolateCheckedDevices()
        val afterIsolate = viewModel.uiState.value
        assertEquals(0, afterIsolate.checkedDevicesCount)
        assertEquals(0, afterIsolate.criticalThreatsCount)
        assertEquals(
            RiskLevel.ISOLATED,
            afterIsolate.devices.first { it.id == "dev-viper-03" }.riskLevel
        )
        assertEquals(
            RiskLevel.ISOLATED,
            afterIsolate.devices.first { it.id == "dev-shadow-09" }.riskLevel
        )
        assertEquals(2, afterIsolate.alerts.size)

        // Select all visible devices and then re-enroll a subset
        val visibleIds = listOf("dev-viper-03", "dev-shadow-09", "dev-elang-04")
        viewModel.toggleSelectAllVisible(visibleIds)
        assertEquals(3, viewModel.uiState.value.checkedDevicesCount)

        viewModel.batchReEnrollCheckedDevices()
        val afterReEnroll = viewModel.uiState.value
        assertEquals(0, afterReEnroll.checkedDevicesCount)
        visibleIds.forEach { id ->
            val device = afterReEnroll.devices.first { it.id == id }
            assertFalse(device.isIsolated)
            assertEquals(RiskLevel.SECURE, device.riskLevel)
            assertEquals(0, device.backgroundDataMb)
        }
        assertEquals(5, afterReEnroll.alerts.size)
    }
}
