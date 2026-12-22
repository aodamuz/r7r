use radio_api as _;
use radio_audio as _;
use radio_core as _;
use radio_db as _;
use radio_dsp as _;
use radio_scheduler as _;

fn main() {
    radio_ingest::run();
    println!("radio-cli");
}
